import { rm } from 'node:fs/promises';

export default async function globalTeardown() {
  await globalThis.__testPostgres?.stop();
  if (globalThis.__testDirectory) await rm(globalThis.__testDirectory, { recursive: true, force: true });
}
