import type { FailureLog, FailureLogEntry } from '../domain/ports/failure-log';

/** Writes one JSON line for each failure, with these four fields and nothing else (BR-26). */
export class StdoutFailureLog implements FailureLog {
  record({ time, step, code, requestId }: FailureLogEntry): void {
    process.stdout.write(`${JSON.stringify({ time: time.toISOString(), step, code, requestId })}\n`);
  }
}
