import { type Browser, chromium } from 'playwright';

import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';
import { DatabaseProxy } from '../support/database-proxy';
import { EntryPage, MESSAGE } from '../support/entry-page';

describe('When the database fails', () => {
  let browser: Browser;
  let database: TestDatabase;
  let proxy: DatabaseProxy;
  let application: RunningApplication;
  let visitor: EntryPage;

  beforeAll(async () => {
    [browser, database] = await Promise.all([chromium.launch(), TestDatabase.create()]);
    proxy = await DatabaseProxy.start(database.appUrl);
    application = await RunningApplication.start(proxy.url);
  });
  beforeEach(async () => {
    await database.reset();
    application.clearLog();
    visitor = await EntryPage.open(browser, application.url);
  });
  afterEach(() => visitor?.close());
  afterAll(async () => {
    await browser?.close();
    await application?.stop();
    await proxy?.stop();
    await database?.close();
  });

  it('[BDD:EMAIL-SUBMIT-007] shows the error and saves nothing when the check fails', async () => {
    await database.refuse('SELECT');
    await visitor.submit('priya@acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
    expect(await database.records()).toEqual([]);
  });

  it('[BDD:EMAIL-SUBMIT-008] shows the error and saves nothing when the save fails', async () => {
    await database.refuse('INSERT');
    await visitor.submit('priya@acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
    expect(await database.records()).toEqual([]);
    expect((await application.failures(1))[0].step).toBe('save');
  });

  it.each([
    ['lookup', 'SELECT'],
    ['save', 'INSERT'],
  ] as const)('[BDD:EMAIL-SUBMIT-023] stops waiting for a slow %s after 2 seconds', async (step, statement) => {
    const release = await database.blockStep(step, 'priya@acme.com');
    const submittedAt = new Date();
    const sent = visitor.page.waitForRequest('**/submissions');
    const answered = visitor.page.waitForResponse('**/submissions');
    await visitor.submit('priya@acme.com');
    await sent;
    const start = performance.now();
    const response = await answered;
    const elapsed = performance.now() - start;

    expect(await response.json()).toEqual({ result: 'FAILED' });
    expect(elapsed).toBeGreaterThan(1900);
    expect(elapsed).toBeLessThan(2500);
    expect(await visitor.shownMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');

    await release();
    await new Promise((resolve) => setTimeout(resolve, 300));
    // The step that hung is still the last one: no other statement started for this submission.
    const statements = await database.applicationStatements(submittedAt);
    expect(statements.filter((query) => query.includes('submission_records'))).toEqual([
      expect.stringMatching(new RegExp(`^${statement}`)),
    ]);
    expect((await application.failures(1)).map((failure) => [failure.step, failure.code])).toEqual([[step, 'TIMEOUT']]);
  });

  it("[BDD:EMAIL-SUBMIT-025] shows the error when the database's reply to a save is lost, then the duplicate message", async () => {
    proxy.loseReplyToNextSave();
    await visitor.submit('priya@acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
    expect(await database.addresses()).toEqual(['priya@acme.com']);
    expect((await application.failures(1)).map(({ step }) => step)).toEqual(['save']);

    await visitor.button.click();
    expect(await visitor.messageAfter(MESSAGE.error)).toBe(MESSAGE.duplicate);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it.each([
    ['', MESSAGE.empty],
    ['omar@acme', MESSAGE.invalid],
  ])('[BDD:EMAIL-REJECT-009] rejects %j before looking up stored addresses', async (entry, message) => {
    await database.refuse('SELECT');
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(message);
    expect(await application.failures(0)).toEqual([]);
  });
});
