import type { EmailAddress } from '../email-address';
import type { SubmissionRecord } from '../submission-record';

export const SUBMISSION_RECORD_REPOSITORY = Symbol('SubmissionRecordRepository');

export type SaveOutcome = 'SAVED' | 'ALREADY_STORED';

/**
 * Both methods reject with a StorageFailure when the database refuses, fails or does not answer.
 * A rejected saveIfNew does not prove that nothing was saved.
 */
export interface SubmissionRecordRepository {
  exists(address: EmailAddress): Promise<boolean>;
  saveIfNew(record: SubmissionRecord): Promise<SaveOutcome>;
}

/** Carries only a code: the database's own error can quote the address. */
export class StorageFailure extends Error {
  constructor(readonly code: string) {
    super('The submission record storage failed');
    this.name = 'StorageFailure';
  }
}
