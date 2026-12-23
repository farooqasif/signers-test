import { randomUUID } from 'node:crypto';

/** A random ID for one request. It is not derived from the entry. */
export function newRequestId(): string {
  return randomUUID();
}
