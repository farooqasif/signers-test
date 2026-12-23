import { BaseError } from 'sequelize';

import { ConfigurationError } from './email-submission/infrastructure/persistence/sequelize.config';

/** Ends the process on an error nobody handled, without printing the error. */
export function exitOnUnexpectedError(): void {
  const exit = (): void => {
    process.stderr.write('Stopped after an unexpected error\n');
    process.exit(1);
  };
  process.on('uncaughtException', exit);
  process.on('unhandledRejection', exit);
}

export function reportStartFailure(error: unknown): void {
  process.stderr.write(`Could not start: ${reasonOf(error)}\n`);
  process.exit(1);
}

function reasonOf(error: unknown): string {
  if (error instanceof ConfigurationError) return error.message;
  // Sequelize keeps the database's error, with its code, in `original`.
  const cause = error instanceof BaseError && 'original' in error ? error.original : error;
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : null;
  return typeof code === 'string' ? code : 'UNKNOWN';
}
