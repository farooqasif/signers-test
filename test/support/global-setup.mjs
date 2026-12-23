// Starts one real PostgreSQL with the log settings that domain-model.md requires, and compiles
// the application. Everything goes into .test-output/, which Git ignores.
import { appendFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import EmbeddedPostgres from 'embedded-postgres';

import { build } from '../../scripts/build.mjs';
import globalTeardown from './global-teardown.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const REQUIRED_LOG_SETTINGS = {
  log_min_error_statement: 'panic',
  log_parameter_max_length_on_error: '0',
  log_parameter_max_length: '0',
  log_error_verbosity: 'terse',
  log_statement: 'none',
  log_min_duration_statement: '-1',
  log_min_duration_sample: '-1',
  log_transaction_sample_rate: '0',
};

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

async function startPostgres(directory, logFile) {
  const port = await freePort();
  const settings = {
    ...REQUIRED_LOG_SETTINGS,
    listen_addresses: '127.0.0.1',
    unix_socket_directories: '',
    log_line_prefix: '%d ',
    fsync: 'off',
  };
  let serverStarted = false;
  const postgres = new EmbeddedPostgres({
    databaseDir: path.join(directory, 'postgres'),
    port,
    user: 'postgres',
    password: 'test-only',
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--no-sync'],
    postgresFlags: Object.entries(settings).flatMap(([name, value]) => ['-c', `${name}=${value}`]),
    onLog: (message) => serverStarted && appendFileSync(logFile, String(message)),
    onError: () => undefined,
  });
  globalThis.__testPostgres = postgres;
  await postgres.initialise();
  serverStarted = true; // Leaves initdb's own output out of the server log.
  await postgres.start();
  const admin = postgres.getPgClient('postgres', '127.0.0.1');
  await admin.connect();
  await admin.query(`CREATE ROLE poc_app LOGIN PASSWORD 'test-only'`);
  await admin.end();
  return port;
}

export default async function globalSetup() {
  const directory = path.join(root, '.test-output', String(process.pid));
  const logFile = path.join(directory, 'postgres.log');
  const buildDir = path.join(directory, 'build');
  await mkdir(directory, { recursive: true });
  globalThis.__testDirectory = directory;
  const [postgres, compiled] = await Promise.allSettled([startPostgres(directory, logFile), build(buildDir)]);
  const failed = [postgres, compiled].find(({ status }) => status === 'rejected');
  if (failed) {
    // Jest skips the teardown when the setup fails.
    await globalTeardown();
    throw failed.reason;
  }
  process.env.TEST_PG_PORT = String(postgres.value);
  process.env.TEST_PG_LOG = logFile;
  process.env.TEST_BUILD_DIR = buildDir;
}
