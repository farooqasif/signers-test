import { type Browser, chromium } from 'playwright';

import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';
import { EntryPage, MESSAGE } from '../support/entry-page';

const SAVED_AT = new Date('2026-12-23T09:30:00Z');

describe('Reject wrong or repeated entries', () => {
  let browser: Browser;
  let database: TestDatabase;
  let application: RunningApplication;
  let visitor: EntryPage;

  beforeAll(async () => {
    [browser, database] = await Promise.all([chromium.launch(), TestDatabase.create()]);
    application = await RunningApplication.start(database.appUrl);
  });
  beforeEach(async () => {
    await database.reset();
    visitor = await EntryPage.open(browser, application.url, (page) =>
      // The browser fires "invalid" when it is about to show a built-in validation message.
      page.addInitScript(() => {
        Object.assign(window, { builtInMessages: 0 });
        addEventListener('invalid', () => ((window as unknown as { builtInMessages: number }).builtInMessages += 1), true);
      }),
    );
  });
  afterEach(() => visitor?.close());
  afterAll(async () => {
    await browser?.close();
    await application?.stop();
    await database?.close();
  });

  const expectRejected = async (entry: string, message: string) => {
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(message);
    expect(await visitor.entry()).toBe(entry);
    expect(await database.records()).toEqual([]);
  };

  it.each([[''], ['  ']])('[BDD:EMAIL-REJECT-001] rejects the empty entry %j', async (entry) => {
    await expectRejected(entry, MESSAGE.empty);
    expect(visitor.submissions()).toHaveLength(1);
  });

  it.each([
    ['no "@"', 'omar.acme.com'],
    ['more than one "@"', 'omar@@acme.com'],
    ['nothing before the "@"', '@acme.com'],
    ['no domain', 'omar@'],
    ['no dot in the domain', 'omar@acme'],
    ['an empty part between dots', 'omar@acme..com'],
    ['an empty first part of the domain', 'omar@.com'],
    ['an empty last part of the domain', 'omar@acme.com.'],
    ['a space inside', 'omar ali@acme.com'],
    ['a comma', 'omar,ali@acme.com'],
    ['a semicolon', 'omar;ali@acme.com'],
    ['two addresses with a comma', 'omar@acme.com,priya@acme.com'],
    ['two addresses with a semicolon', 'omar@acme.com;priya@acme.com'],
    ['two addresses with a space', 'omar@acme.com priya@acme.com'],
  ])('[BDD:EMAIL-REJECT-002] rejects an entry with %s', async (_reason, entry) => {
    await expectRejected(entry, MESSAGE.invalid);
    expect(visitor.submissions()).toHaveLength(1);
  });

  it.each([
    ['the shortest possible parts', 'a@b.c'],
    ['several dots in the domain', 'omar@mail.acme.co.uk'],
    ['a dot and a plus sign before the "@"', 'omar.ali+test@acme.com'],
    ['a zero-width space', 'omar\u200bali@acme.com'],
  ])('[BDD:EMAIL-REJECT-003] accepts an entry with %s', async (_reason, entry) => {
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual([entry]);
  });

  it.each([
    ['only a tab and a non-breaking space', '\t\u00a0', MESSAGE.empty],
    ['a tab inside', 'omar\tali@acme.com', MESSAGE.invalid],
    ['a non-breaking space inside', 'omar\u00a0ali@acme.com', MESSAGE.invalid],
  ])('[BDD:EMAIL-REJECT-004] treats other whitespace like spaces: %s', async (_name, entry, message) => {
    await expectRejected(entry, message);
    expect(visitor.submissions()).toHaveLength(1);
  });

  it.each([
    ['', MESSAGE.empty],
    ['omar@acme', MESSAGE.invalid],
  ])("[BDD:EMAIL-REJECT-005] shows the page's own message for %j, not the browser's", async (entry, message) => {
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(message);
    const builtIn = await visitor.field.evaluate((field: HTMLInputElement) => ({
      shown: (window as unknown as { builtInMessages: number }).builtInMessages,
      text: field.validationMessage,
    }));
    expect(builtIn).toEqual({ shown: 0, text: '' });
  });

  it('[BDD:EMAIL-REJECT-006] saves a rejected entry after it is corrected', async () => {
    await visitor.submit('omar@acme');
    expect(await visitor.nextMessage()).toBe(MESSAGE.invalid);
    await visitor.field.press('End');
    await visitor.page.keyboard.type('.com');
    await visitor.button.click();
    expect(await visitor.messageAfter(MESSAGE.invalid)).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual(['omar@acme.com']);
  });

  it.each([['priya@acme.com'], ['Priya@Acme.com']])(
    '[BDD:EMAIL-REJECT-007] rejects %s when it is already stored',
    async (entry) => {
      await database.store('priya@acme.com', SAVED_AT);
      await visitor.submit(entry);
      expect(await visitor.nextMessage()).toBe(MESSAGE.duplicate);
      expect(await visitor.entry()).toBe(entry);
      expect(await database.records()).toEqual([
        { comparison_key: 'priya@acme.com', email_address: 'priya@acme.com', submitted_at: SAVED_AT },
      ]);
    },
  );

  it('[BDD:EMAIL-REJECT-008] saves one record when two visitors submit the same new address together', async () => {
    const other = await EntryPage.open(browser, application.url);
    // Both saves wait for the same lock, so both checks found no record.
    const release = await database.blockStep('save', 'priya@acme.com');
    const submittedAt = new Date();
    await Promise.all([visitor.submit('priya@acme.com'), other.submit('PRIYA@acme.com')]);
    await database.waitForSaves(2, submittedAt);
    await release();

    const messages = [await visitor.nextMessage(), await other.nextMessage()];
    await other.close();
    expect(messages.sort()).toEqual([MESSAGE.saved, MESSAGE.duplicate].sort());
    expect(await database.records()).toHaveLength(1);
  });

  it('[BDD:EMAIL-REJECT-010] passes the 10-submission test', async () => {
    const submissions = [
      ['one@example.com', MESSAGE.saved],
      ['two@example.com', MESSAGE.saved],
      ['three@example.com', MESSAGE.saved],
      ['four@example.com', MESSAGE.saved],
      ['five@example.com', MESSAGE.saved],
      ['six@example.com', MESSAGE.saved],
      ['seven@example', MESSAGE.invalid],
      ['a@example.com, b@example.com', MESSAGE.invalid],
      ['', MESSAGE.empty],
      ['ONE@example.com', MESSAGE.duplicate],
    ];
    expect(await database.records()).toEqual([]);
    let afterSix: unknown;
    for (const [index, [entry, message]] of submissions.entries()) {
      await visitor.field.fill(entry);
      const answered = visitor.page.waitForResponse('**/submissions');
      const press = performance.now();
      await visitor.button.click();
      await answered;
      expect(await visitor.nextMessage()).toBe(message);
      expect(performance.now() - press).toBeLessThan(2000);
      if (index === 5) afterSix = await database.records();
    }
    const records = await database.records();
    expect(records).toHaveLength(6);
    expect(records).toEqual(afterSix);
    expect(records[0]).toMatchObject({ email_address: 'one@example.com' });
  });

  it('[BDD:EMAIL-REJECT-012] shows the error for an entry larger than 100 KB', async () => {
    const entry = `${'a'.repeat(102_400)}@acme.com`;
    await visitor.submit(entry);
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe(entry);
    expect(await database.records()).toEqual([]);
    expect((await visitor.submissions()[0].response())?.status()).toBe(413);
  });
});
