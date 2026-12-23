import type { SubmissionResult } from '../domain/submission-result';

export const SUBMIT_ENTRY = Symbol('SubmitEntry');

export interface SubmitEntry {
  /** Checks one entry, saves it if it is new, and returns the result. */
  submit(entry: string): Promise<SubmissionResult>;
}
