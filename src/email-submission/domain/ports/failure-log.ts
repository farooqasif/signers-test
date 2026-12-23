export const FAILURE_LOG = Symbol('FailureLog');

export type FailureStep = 'request' | 'lookup' | 'save' | 'other';

/** Holds nothing taken from the entry or from an error's text (REQ-31). */
export interface FailureLogEntry {
  readonly time: Date;
  readonly step: FailureStep;
  readonly code: string;
  readonly requestId: string;
}

export interface FailureLog {
  record(entry: FailureLogEntry): void;
}
