import { randomBytes } from 'node:crypto';

import { QueryTypes, type Sequelize } from 'sequelize';

import { TestDatabase } from '../../../../test/support/database';
import { EmailAddress } from '../../domain/email-address';
import { StorageFailure } from '../../domain/ports/submission-record.repository';
import { SubmissionRecord } from '../../domain/submission-record';
import { SequelizeSubmissionRecordRepository } from './sequelize-submission-record.repository';
import { createSequelize } from './sequelize.config';
import { defineSubmissionRecordModel } from './submission-record.model';

const SAVED_AT = new Date('2026-12-23T09:30:00.123Z');

const address = (entry: string): EmailAddress => {
  const parsed = EmailAddress.parse(entry);
  if (typeof parsed === 'string') throw new Error(parsed);
  return parsed;
};
const record = (entry: string, time = SAVED_AT) => SubmissionRecord.create(address(entry), time);

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  const error: unknown = await work.then(
    () => new Error('expected a failure'),
    (reason: unknown) => reason,
  );
  if (!(error instanceof StorageFailure)) throw error;
  expect(error.message).not.toContain('acme');
  return error.code;
};

describe('SequelizeSubmissionRecordRepository on a real PostgreSQL', () => {
  let database: TestDatabase;
  let sequelize: Sequelize;
  let repository: SequelizeSubmissionRecordRepository;

  beforeAll(async () => {
    database = await TestDatabase.create();
    sequelize = createSequelize(database.appUrl);
    repository = new SequelizeSubmissionRecordRepository(sequelize);
  });
  beforeEach(() => database.reset());
  afterAll(async () => {
    await sequelize?.close();
    await database?.close();
  });

  it('creates the table that the specification describes', async () => {
    const { rows } = await database.admin.query(
      `SELECT column_name, data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'submission_records' ORDER BY ordinal_position`,
    );
    expect(rows).toEqual([
      { column_name: 'comparison_key', data_type: 'text', is_nullable: 'NO' },
      { column_name: 'email_address', data_type: 'text', is_nullable: 'NO' },
      { column_name: 'submitted_at', data_type: 'timestamp with time zone', is_nullable: 'NO' },
    ]);
    const indexes = await database.admin.query(
      `SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'submission_records'`,
    );
    expect(indexes.rows).toHaveLength(1);
    expect(indexes.rows[0].indexdef).toMatch(/UNIQUE INDEX .*\(comparison_key\)/);
  });

  it('has a model that matches the migrated table', async () => {
    await repository.saveIfNew(record('Priya@Acme.com'));
    const rows = await defineSubmissionRecordModel(sequelize).findAll({ raw: true });
    expect(rows).toEqual([
      { comparisonKey: 'priya@acme.com', emailAddress: 'Priya@Acme.com', submittedAt: SAVED_AT },
    ]);
  });

  it('saves a new record as typed, with its time', async () => {
    await expect(repository.saveIfNew(record('Priya@Acme.com'))).resolves.toBe('SAVED');
    expect(await database.records()).toEqual([
      { comparison_key: 'priya@acme.com', email_address: 'Priya@Acme.com', submitted_at: SAVED_AT },
    ]);
  });

  it('finds a stored address in any case (BR-08)', async () => {
    await expect(repository.exists(address('priya@acme.com'))).resolves.toBe(false);
    await repository.saveIfNew(record('priya@acme.com'));
    await expect(repository.exists(address('PRIYA@acme.com'))).resolves.toBe(true);
  });

  it('leaves the stored record unchanged when the key exists (BR-09)', async () => {
    await repository.saveIfNew(record('priya@acme.com'));
    const later = record('Priya@Acme.com', new Date('2027-01-01T00:00:00Z'));
    await expect(repository.saveIfNew(later)).resolves.toBe('ALREADY_STORED');
    expect(await database.records()).toEqual([
      { comparison_key: 'priya@acme.com', email_address: 'priya@acme.com', submitted_at: SAVED_AT },
    ]);
  });

  it('saves one of several simultaneous records with the same key (BR-10)', async () => {
    const entries = ['priya@acme.com', 'PRIYA@acme.com', 'Priya@acme.com', 'priya@ACME.com'];
    const outcomes = await Promise.all(entries.map((entry) => repository.saveIfNew(record(entry))));
    expect(outcomes.sort()).toEqual(['ALREADY_STORED', 'ALREADY_STORED', 'ALREADY_STORED', 'SAVED']);
    expect(await database.records()).toHaveLength(1);
  });

  it("gives only the database's error code when it refuses (BR-13, BR-26)", async () => {
    await database.refuse('SELECT');
    expect(await codeOf(repository.exists(address('priya@acme.com')))).toBe('42501');
    await database.reset();
    await database.refuse('INSERT');
    expect(await codeOf(repository.saveIfNew(record('priya@acme.com')))).toBe('42501');
  });

  it('gives the connection error code when the database cannot be reached', async () => {
    const unreachable = createSequelize('postgres://poc_app:test-only@127.0.0.1:1/none');
    const offline = new SequelizeSubmissionRecordRepository(unreachable);
    expect(await codeOf(offline.exists(address('priya@acme.com')))).toBe('ECONNREFUSED');
    await unreachable.close();
  });

  it('stops a statement that is still running after 2 seconds', async () => {
    const release = await database.blockStep('save', 'priya@acme.com');
    const start = performance.now();
    const code = await codeOf(repository.saveIfNew(record('priya@acme.com')));
    const elapsed = performance.now() - start;
    // The client can give up just before the server does. The block stays until the server has
    // stopped the statement by itself; otherwise the save could still go through.
    await database.waitUntilIdle(500);
    await release();
    // The server's statement_timeout and the client's query_timeout are both 2 seconds.
    expect(['57014', 'UNKNOWN']).toContain(code);
    expect(elapsed).toBeGreaterThanOrEqual(1950);
    expect(elapsed).toBeLessThan(3000);
    expect(await database.records()).toEqual([]);
  });

  it('applies the 2-second limits to the pool, the connection and the statements', async () => {
    const rows = await sequelize.query('SHOW statement_timeout', { type: QueryTypes.SELECT });
    expect(rows).toEqual([{ statement_timeout: '2s' }]);
    expect(Reflect.get(sequelize, 'options')).toMatchObject({
      logging: false,
      pool: { acquire: 2000 },
      dialectOptions: { connectionTimeoutMillis: 2000, query_timeout: 2000 },
    });
  });

  it('cannot store a key above the index limit of about 2.7 KB (ES2-03)', async () => {
    // Random text, because PostgreSQL compresses repetitive keys and then accepts longer ones.
    const local = (length: number) => randomBytes(length).toString('hex').slice(0, length);
    const atLimit = `${local(2690 - '@acme.com'.length)}@acme.com`;
    const aboveLimit = `${local(6000)}@acme.com`;
    await expect(repository.saveIfNew(record(atLimit))).resolves.toBe('SAVED');
    expect(await codeOf(repository.saveIfNew(record(aboveLimit)))).toBe('54000');
    expect(await database.records()).toHaveLength(1);
  });
});
