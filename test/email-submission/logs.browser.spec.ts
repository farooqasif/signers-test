import { Client } from 'pg';
import { type Browser, chromium } from 'playwright';

import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';
import { EntryPage, MESSAGE } from '../support/entry-page';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** domain-model.md, Keeping Addresses Out of Logs. */
const REQUIRED_SETTINGS = {
  log_error_verbosity: 'terse',
  log_min_duration_sample: '-1',
  log_min_duration_statement: '-1',
  log_min_error_statement: 'panic',
  log_parameter_max_length: '0',
  log_parameter_max_length_on_error: '0',
  log_statement: 'none',
  log_transaction_sample_rate: '0',
};

describe('Keeping addresses out of every log', () => {
  let browser: Browser;
  let database: TestDatabase;
  let application: RunningApplication;
  let visitor: EntryPage;

  beforeAll(async () => {
    [browser, database] = await Promise.all([chromium.launch(), TestDatabase.create()]);
    application = await RunningApplication.start(database.appUrl);
  });
  beforeEach(async () => {
    await database.reset();
    application.clearLog();
    visitor = await EntryPage.open(browser, application.url);
  });
  afterEach(() => visitor?.close());
  afterAll(async () => {
    await browser?.close();
    await application?.stop();
    await database?.close();
  });

  /** Reads the browser console, the application's output and the PostgreSQL log. */
  const expectNoTraceOf = async (entry: string) => {
    const logs = {
      page: await visitor.consoleLog(),
      system: application.log(),
      database: await database.serverLog(),
    };
    for (const log of Object.values(logs)) {
      expect(log).not.toContain(entry);
      expect(log.toLowerCase()).not.toContain(entry.toLowerCase());
    }
  };

  it.each([
    ['look up', 'SELECT', 'lookup'],
    ['save', 'INSERT', 'save'],
  ] as const)('[BDD:EMAIL-SUBMIT-016] logs one failure without the address when it cannot %s', async (_action, right, step) => {
    await database.refuse(right);
    await visitor.submit('priya@acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);

    expect(await application.failures(1)).toEqual([
      { time: expect.stringMatching(ISO_UTC), step, code: '42501', requestId: expect.stringMatching(UUID) },
    ]);
    expect(application.log()).not.toContain('priya@acme.com');
  });

  it.each([
    ['a new address', null, 'priya@acme.com', MESSAGE.saved],
    ['a stored address', 'priya@acme.com', 'Priya@Acme.com', MESSAGE.duplicate],
    ['an invalid entry', null, 'omar@acme', MESSAGE.invalid],
  ])('[BDD:EMAIL-SUBMIT-018] leaves no trace of %s in any log', async (_name, stored, entry, message) => {
    if (stored) await database.store(stored, new Date());
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(message);
    await expectNoTraceOf(entry);
  });

  it('leaves no trace in any log when the save itself meets a stored address (BR-17)', async () => {
    // Both checks pass before either save: the save of the second one meets the first one's record.
    const other = await EntryPage.open(browser, application.url);
    const release = await database.blockStep('save', 'priya@acme.com');
    const submittedAt = new Date();
    await Promise.all([visitor.submit('priya@acme.com'), other.submit('Priya@Acme.com')]);
    await database.waitForSaves(2, submittedAt);
    await release();
    const messages = [await visitor.nextMessage(), await other.nextMessage()];
    await other.close();
    expect(messages.sort()).toEqual([MESSAGE.saved, MESSAGE.duplicate].sort());
    await expectNoTraceOf('priya@acme.com');
  });

  it.each([
    ['refuses the duplicate check', 'SELECT', 'permission denied for table submission_records'],
    ['refuses the save', 'INSERT', 'permission denied for table submission_records'],
    ['stops a save that takes too long', null, 'canceling statement due to statement timeout'],
  ] as const)('[BDD:EMAIL-SUBMIT-020] leaves no address in any log when the database %s', async (_name, refused, logged) => {
    const { rows } = await database.admin.query<{ name: string; setting: string }>(
      'SELECT name, setting FROM pg_settings WHERE name = ANY($1)',
      [Object.keys(REQUIRED_SETTINGS)],
    );
    expect(Object.fromEntries(rows.map(({ name, setting }) => [name, setting]))).toEqual(REQUIRED_SETTINGS);
    const errorsBefore = (await database.ownLog()).split(logged).length;

    const release = refused ? null : await database.blockStep('save', 'priya@acme.com');
    if (refused) await database.refuse(refused);
    await visitor.submit('Priya@Acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);

    // The database did log this failure, so its log is being read, and it holds no address.
    let errors = errorsBefore;
    for (const end = Date.now() + 5000; errors === errorsBefore && Date.now() < end; ) {
      errors = (await database.ownLog()).split(logged).length;
    }
    await release?.();
    expect(errors).toBe(errorsBefore + 1);
    await application.failures(1);
    await expectNoTraceOf('Priya@Acme.com');
  });

  it('would see an address in the PostgreSQL log if a setting were wrong', async () => {
    const wrong = new Client(database.ownerUrl);
    await wrong.connect();
    await wrong.query("SET log_min_error_statement = 'error'");
    await wrong.query("SELECT 1 / 0 AS \"control@example.com\"").catch(() => undefined);
    await wrong.end();
    expect(await database.serverLog()).toContain('control@example.com');
  });
});
