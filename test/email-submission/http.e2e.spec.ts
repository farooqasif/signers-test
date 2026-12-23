import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { SUBMIT_ENTRY } from '../../src/email-submission/application/submit-entry.use-case';
import { CLOCK } from '../../src/email-submission/domain/ports/clock';
import { FAILURE_LOG, type FailureLogEntry } from '../../src/email-submission/domain/ports/failure-log';
import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const LIMIT_BYTES = 102_400;

/** A JSON request body of exactly this many bytes. */
const bodyOf = (bytes: number): string => {
  const empty = JSON.stringify({ entry: 'priya@acme.com' });
  return JSON.stringify({ entry: `priya@acme.com${'x'.repeat(bytes - empty.length)}` });
};

describe('POST /submissions', () => {
  let database: TestDatabase;
  let application: RunningApplication;

  beforeAll(async () => {
    database = await TestDatabase.create();
    application = await RunningApplication.start(database.appUrl);
  });
  beforeEach(async () => {
    await database.reset();
    application.clearLog();
  });
  afterAll(async () => {
    await application?.stop();
    await database?.close();
  });

  const post = (body: string, type = 'application/json') =>
    request(application.url).post('/submissions').set('Content-Type', type).send(body);

  it.each([
    ['text that is not valid JSON', '{"entry": "priya@acme.com', 400],
    ['JSON without an entry', '{"contactdetail": "priya@acme.com"}', 400],
    ['a number instead of a text entry', '{"entry": 7050170501}', 400],
    ['an empty value instead of a text entry', '{"entry": null, "remark": "priya@acme.com"}', 400],
    ['more than 100 KB', bodyOf(LIMIT_BYTES + 1), 413],
  ])('[BDD:EMAIL-REJECT-011] refuses %s', async (_content, body, status) => {
    const response = await post(body);

    expect(response.status).toBe(status);
    expect(response.text).toBe('');
    expect(await database.records()).toEqual([]);
    const failures = await application.failures(1);
    expect(failures).toEqual([
      {
        time: expect.stringMatching(ISO_UTC),
        step: 'request',
        code: String(status),
        requestId: expect.stringMatching(UUID),
      },
    ]);
    const logs = application.log() + (await database.serverLog());
    for (const part of ['priya', 'acme', 'contactdetail', 'remark', '7050170501', 'xxxx']) {
      expect(logs).not.toContain(part);
    }
  });

  it.each([
    ['no body', '', 'application/json'],
    ['a JSON text', '"priya@acme.com"', 'application/json'],
    ['a JSON list', '["priya@acme.com"]', 'application/json'],
    ['JSON null', 'null', 'application/json'],
    ['a form', 'entry=priya%40acme.com', 'application/x-www-form-urlencoded'],
    ['an unknown character set', '{"entry":"priya@acme.com"}', 'application/json; charset=none'],
  ])('answers 400 with an empty body to %s (BR-24)', async (_name, body, type) => {
    const response = await post(body, type);
    expect(response.status).toBe(400);
    expect(response.text).toBe('');
    expect((await application.failures(1)).map(({ step, code }) => ({ step, code }))).toEqual([
      { step: 'request', code: '400' },
    ]);
    expect(await database.records()).toEqual([]);
  });

  it('refuses a body over 100 KB whatever its content type (BR-24)', async () => {
    const response = await post('x'.repeat(LIMIT_BYTES + 1), 'text/plain');
    expect(response.status).toBe(413);
  });

  it('accepts a body of exactly 100 KB (BR-24)', async () => {
    const response = await post(`{"entry":"omar@acme"${' '.repeat(LIMIT_BYTES - 21)}}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ result: 'INVALID_FORMAT' });
  });

  it('answers every checked entry with status 200 and only the result', async () => {
    const answers = [];
    for (const entry of ['', 'omar@acme', 'priya@acme.com', 'priya@acme.com']) {
      const { status, body } = await post(JSON.stringify({ entry }));
      answers.push([status, body]);
    }
    expect(answers).toEqual([
      [200, { result: 'EMPTY' }],
      [200, { result: 'INVALID_FORMAT' }],
      [200, { result: 'SAVED' }],
      [200, { result: 'DUPLICATE' }],
    ]);
    expect(await application.failures(0)).toEqual([]);
  });

  it('answers an unknown path with 404, an empty body and no log entry', async () => {
    const response = await request(application.url).get('/priya@acme.com');
    expect(response.status).toBe(404);
    expect(response.text).toBe('');
    expect(application.log()).toBe('');
  });
});

describe('with a fixed server clock', () => {
  let database: TestDatabase;
  let app: INestApplication;

  beforeAll(async () => {
    database = await TestDatabase.create();
    process.env.DATABASE_URL = database.appUrl;
    const testing = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CLOCK)
      .useValue({ now: () => new Date('2026-12-23T09:30:00Z') })
      .compile();
    app = testing.createNestApplication({ bodyParser: false, logger: false });
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
    await database?.close();
  });

  it('[BDD:EMAIL-SUBMIT-006] keeps the typed case and records the time of saving in UTC', async () => {
    const response = await request(app.getHttpServer()).post('/submissions').send({ entry: 'Priya@Acme.com' });

    expect(response.body).toEqual({ result: 'SAVED' });
    expect(await database.records()).toEqual([
      {
        comparison_key: 'priya@acme.com',
        email_address: 'Priya@Acme.com',
        submitted_at: new Date('2026-12-23T09:30:00Z'),
      },
    ]);
  });
});

describe('when the system has an unexpected error', () => {
  it('answers 500 with an empty body and logs the step "other" without the error (BR-26)', async () => {
    process.env.DATABASE_URL = 'postgres://unused.example/none';
    const failures: FailureLogEntry[] = [];
    const testing = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SUBMIT_ENTRY)
      .useValue({ submit: () => Promise.reject(new Error('broken for priya@acme.com')) })
      .overrideProvider(FAILURE_LOG)
      .useValue({ record: (entry: FailureLogEntry) => failures.push(entry) })
      .compile();
    const app = testing.createNestApplication({ bodyParser: false, logger: false });
    await app.init();

    const response = await request(app.getHttpServer()).post('/submissions').send({ entry: 'priya@acme.com' });
    await app.close();

    expect(response.status).toBe(500);
    expect(response.text).toBe('');
    expect(failures).toEqual([
      { time: expect.any(Date), step: 'other', code: 'UNKNOWN', requestId: expect.stringMatching(UUID) },
    ]);
  });
});
