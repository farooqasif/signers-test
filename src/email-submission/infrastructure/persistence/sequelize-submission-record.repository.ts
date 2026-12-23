import { BaseError, QueryTypes, type Sequelize } from 'sequelize';

import type { EmailAddress } from '../../domain/email-address';
import {
  type SaveOutcome,
  StorageFailure,
  type SubmissionRecordRepository,
} from '../../domain/ports/submission-record.repository';
import type { SubmissionRecord } from '../../domain/submission-record';

const POSTGRES_OR_CONNECTION_CODE = /^(?:[0-9A-Z]{5}|E[A-Z_]+)$/;

/**
 * Raw queries with `bind`: the values travel outside the SQL text. Model methods would write them
 * into it, where a database log could pick them up (REQ-31).
 */
export class SequelizeSubmissionRecordRepository implements SubmissionRecordRepository {
  constructor(private readonly sequelize: Sequelize) {}

  async exists(address: EmailAddress): Promise<boolean> {
    const rows = await this.query('SELECT 1 FROM public.submission_records WHERE comparison_key = $1', [
      address.comparisonKey,
    ]);
    return rows.length > 0;
  }

  async saveIfNew(record: SubmissionRecord): Promise<SaveOutcome> {
    // DO NOTHING raises no error for an existing key, so PostgreSQL has no conflict to log (BR-17).
    const inserted = await this.query(
      `INSERT INTO public.submission_records (comparison_key, email_address, submitted_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (comparison_key) DO NOTHING
       RETURNING 1`,
      [record.emailAddress.comparisonKey, record.emailAddress.value, record.submittedAt.toISOString()],
    );
    return inserted.length > 0 ? 'SAVED' : 'ALREADY_STORED';
  }

  /** Returns the statement's rows, or rejects with nothing but an error code. */
  private async query(sql: string, bind: string[]): Promise<object[]> {
    try {
      // SELECT is Sequelize's type for "return the rows"; the save returns its rows with RETURNING.
      return await this.sequelize.query(sql, { bind, type: QueryTypes.SELECT });
    } catch (error) {
      throw new StorageFailure(codeOf(error));
    }
  }
}

function codeOf(error: unknown): string {
  const cause = error instanceof BaseError && 'original' in error ? error.original : error;
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : null;
  return typeof code === 'string' && POSTGRES_OR_CONNECTION_CODE.test(code) ? code : 'UNKNOWN';
}
