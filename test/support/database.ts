import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { Client } from 'pg';

import { migrate } from '../../src/email-submission/infrastructure/persistence/migrate';
import { createSequelize } from '../../src/email-submission/infrastructure/persistence/sequelize.config';

const setting = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: run the tests through Jest's global setup`);
  return value;
};

const urlFor = (user: string, database: string) =>
  `postgres://${user}:test-only@127.0.0.1:${setting('TEST_PG_PORT')}/${database}`;

export interface StoredRecord {
  comparison_key: string;
  email_address: string;
  submitted_at: Date;
}

/** A separate, migrated database on the test PostgreSQL. The application's role may only read and insert. */
export class TestDatabase {
  private readonly blockers = new Set<Client>();

  private constructor(
    readonly name: string,
    readonly appUrl: string,
    readonly ownerUrl: string,
    readonly admin: Client,
  ) {}

  static async create(): Promise<TestDatabase> {
    const name = `test_${randomUUID().replace(/-/g, '')}`;
    const server = new Client(urlFor('postgres', 'postgres'));
    await server.connect();
    await server.query(`CREATE DATABASE ${name}`);
    await server.end();

    const owner = createSequelize(urlFor('postgres', name));
    await migrate(owner);
    await owner.close();

    const admin = new Client(urlFor('postgres', name));
    await admin.connect();
    const database = new TestDatabase(name, urlFor('poc_app', name), urlFor('postgres', name), admin);
    await database.reset();
    return database;
  }

  /** Releases every block, empties the table and gives the application back its rights. */
  async reset(): Promise<void> {
    await this.releaseBlocks();
    await this.admin.query('TRUNCATE public.submission_records');
    await this.admin.query('GRANT SELECT, INSERT ON public.submission_records TO poc_app');
  }

  async refuse(right: 'SELECT' | 'INSERT'): Promise<void> {
    await this.admin.query(`REVOKE ${right} ON public.submission_records FROM poc_app`);
  }

  async store(emailAddress: string, submittedAt: Date): Promise<void> {
    await this.admin.query('INSERT INTO public.submission_records VALUES ($1, $2, $3)', [
      emailAddress.toLowerCase(),
      emailAddress,
      submittedAt,
    ]);
  }

  async records(): Promise<StoredRecord[]> {
    const { rows } = await this.admin.query<StoredRecord>(
      'SELECT * FROM public.submission_records ORDER BY submitted_at, comparison_key',
    );
    return rows;
  }

  async addresses(): Promise<string[]> {
    return (await this.records()).map((record) => record.email_address);
  }

  /**
   * Makes one database step hang by holding a lock in an open transaction: the lookup waits for the
   * whole table, the save waits for an uncommitted record with the same key. Returns the release.
   */
  async blockStep(step: 'lookup' | 'save', comparisonKey: string): Promise<() => Promise<void>> {
    const blocker = new Client(urlFor('postgres', this.name));
    await blocker.connect();
    await blocker.query('BEGIN');
    if (step === 'lookup') {
      await blocker.query('LOCK TABLE public.submission_records IN ACCESS EXCLUSIVE MODE');
    } else {
      await blocker.query('INSERT INTO public.submission_records VALUES ($1, $1, now())', [comparisonKey]);
    }
    this.blockers.add(blocker);
    return () => this.releaseBlocks();
  }

  private async releaseBlocks(): Promise<void> {
    const open = [...this.blockers];
    this.blockers.clear();
    // Ending the connection rolls its transaction back.
    await Promise.all(open.map((blocker) => blocker.end()));
  }

  /** The last statement of each application connection, if it started after the given time. */
  async applicationStatements(since = new Date(0)): Promise<string[]> {
    const { rows } = await this.admin.query<{ query: string }>(
      `SELECT query FROM pg_stat_activity WHERE datname = $1 AND usename = 'poc_app' AND query_start > $2`,
      [this.name, since],
    );
    return rows.map(({ query }) => query);
  }

  /** Waits until this many connections of the application have started a save after the given time. */
  async waitForSaves(count: number, since: Date): Promise<void> {
    for (const end = Date.now() + 1500; Date.now() < end; ) {
      const saves = (await this.applicationStatements(since)).filter((query) => query.startsWith('INSERT'));
      if (saves.length >= count) return;
    }
    throw new Error(`Fewer than ${count} saves started`);
  }

  /** Waits until PostgreSQL runs no statement for the application any more. */
  async waitUntilIdle(limitMs: number): Promise<void> {
    for (const end = Date.now() + limitMs; Date.now() < end; ) {
      const { rows } = await this.admin.query(
        `SELECT 1 FROM pg_stat_activity WHERE datname = $1 AND usename = 'poc_app' AND state = 'active'`,
        [this.name],
      );
      if (rows.length === 0) return;
    }
    throw new Error('PostgreSQL is still running a statement for the application');
  }

  /** What this database, and no other on the server, wrote to the server log. */
  async ownLog(): Promise<string> {
    const lines = (await this.serverLog()).split('\n');
    return lines.filter((line) => line.startsWith(`${this.name} `)).join('\n');
  }

  /**
   * The complete PostgreSQL server log so far. Writes a marker to the log and waits for it, so
   * everything logged before this call is included.
   */
  async serverLog(): Promise<string> {
    const marker = `log-marker-${randomUUID()}`;
    await this.admin.query(`DO $$ BEGIN RAISE LOG '${marker}'; END $$`);
    for (const end = Date.now() + 5000; Date.now() < end; ) {
      const log = await readFile(setting('TEST_PG_LOG'), 'utf8');
      if (log.includes(marker)) return log;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error('The PostgreSQL log did not show the marker');
  }

  async close(): Promise<void> {
    await this.releaseBlocks();
    await this.admin.end();
  }
}
