import { EmailAddress } from '../domain/email-address';
import type { Clock } from '../domain/ports/clock';
import type { FailureLog, FailureStep } from '../domain/ports/failure-log';
import { StorageFailure, type SubmissionRecordRepository } from '../domain/ports/submission-record.repository';
import { SubmissionRecord } from '../domain/submission-record';
import { SubmissionResult } from '../domain/submission-result';
import { newRequestId } from './request-id';
import type { SubmitEntry } from './submit-entry.use-case';

const DATABASE_LIMIT_MS = 2000;

class LimitReached extends Error {}

/** One total limit for all database steps of a submission (BR-25). */
class TimeLimit {
  private readonly start = performance.now();
  private timer?: NodeJS.Timeout;
  private readonly reached: Promise<never>;

  constructor(private readonly limitMs: number) {
    this.reached = new Promise((_resolve, reject) => {
      this.timer = setTimeout(() => reject(new LimitReached()), limitMs);
    });
    this.reached.catch(() => undefined);
  }

  /** Waits for the step until the limit. An outcome that comes later is discarded. */
  async wait<T>(step: Promise<T>): Promise<T> {
    try {
      return await Promise.race([step, this.reached]);
    } finally {
      // The timer can run late, so the clock decides.
      if (performance.now() - this.start >= this.limitMs) throw new LimitReached();
    }
  }

  stop(): void {
    clearTimeout(this.timer);
  }
}

export class SubmitEntryService implements SubmitEntry {
  constructor(
    private readonly repository: SubmissionRecordRepository,
    private readonly clock: Clock,
    private readonly failureLog: FailureLog,
  ) {}

  async submit(entry: string): Promise<SubmissionResult> {
    const address = EmailAddress.parse(entry);
    if (address === 'EMPTY') return SubmissionResult.EMPTY;
    if (address === 'INVALID_FORMAT') return SubmissionResult.INVALID_FORMAT;

    const limit = new TimeLimit(DATABASE_LIMIT_MS);
    let step: FailureStep = 'lookup';
    try {
      if (await limit.wait(this.repository.exists(address))) return SubmissionResult.DUPLICATE;
      step = 'save';
      const record = SubmissionRecord.create(address, this.clock.now());
      const outcome = await limit.wait(this.repository.saveIfNew(record));
      return outcome === 'SAVED' ? SubmissionResult.SAVED : SubmissionResult.DUPLICATE;
    } catch (error) {
      this.failureLog.record({
        time: this.clock.now(),
        step,
        code: codeOf(error),
        requestId: newRequestId(),
      });
      return SubmissionResult.FAILED;
    } finally {
      limit.stop();
    }
  }
}

function codeOf(error: unknown): string {
  if (error instanceof LimitReached) return 'TIMEOUT';
  if (error instanceof StorageFailure) return error.code;
  return 'UNKNOWN';
}
