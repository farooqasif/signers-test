import { spawnSync } from 'node:child_process';
import path from 'node:path';

import { TestDatabase } from '../support/database';

const run = (args: string[], env: Record<string, string> = {}) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, {
    cwd: process.env.TEST_BUILD_DIR,
    env: { PATH: process.env.PATH, ...env },
    encoding: 'utf8',
  });
  return { status, stdout, stderr };
};

describe('The processes of the application', () => {
  it('does not start without a database URL, and says so', () => {
    expect(run(['main.js'], { PORT: '0' })).toEqual({
      status: 1,
      stdout: '',
      stderr: 'Could not start: DATABASE_URL is not set\n',
    });
  });

  it('stops on an unexpected error without printing it (BR-17)', () => {
    const module = JSON.stringify(path.join(process.env.TEST_BUILD_DIR ?? '', 'process-errors.js'));
    for (const failure of ["throw new Error('priya@acme.com')", "Promise.reject(new Error('priya@acme.com'))"]) {
      expect(run(['-e', `require(${module}).exitOnUnexpectedError(); ${failure}`])).toEqual({
        status: 1,
        stdout: '',
        stderr: 'Stopped after an unexpected error\n',
      });
    }
  });

  it('creates the table with db:migrate, and can run again', async () => {
    const database = await TestDatabase.create();
    await database.admin.query('DROP TABLE public.submission_records, public."SequelizeMeta"');
    const upToDate = { status: 0, stdout: 'The database is up to date\n', stderr: '' };
    expect(run(['migrate.js'], { DATABASE_URL: database.ownerUrl })).toEqual(upToDate);
    await database.store('priya@acme.com', new Date());
    expect(run(['migrate.js'], { DATABASE_URL: database.ownerUrl })).toEqual(upToDate);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
    await database.close();
  });
});
