import { type Browser, chromium } from 'playwright';

import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';
import { EntryPage, MESSAGE } from '../support/entry-page';

// The page's clock is stopped in these tests, so "2 seconds" is exact and "at once" means that no
// time passed at all.
describe('Waiting for the result', () => {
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
    visitor = await EntryPage.openWithStoppedClock(browser, application.url);
  });
  afterEach(() => visitor?.close());
  afterAll(async () => {
    await browser?.close();
    await application?.stop();
    await database?.close();
  });

  it('[BDD:EMAIL-SUBMIT-009] shows the error 2 seconds after the press when no result arrives', async () => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    const unanswered = await held.next();

    await visitor.pass(1999);
    expect(await visitor.shownMessage()).toBe('');
    await visitor.pass(1);
    expect(await visitor.shownMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');

    await unanswered.abort();
    await held.stop();
    await visitor.button.click();
    expect(await visitor.messageAfter(MESSAGE.error)).toBe(MESSAGE.saved);
    expect(visitor.submissions()).toHaveLength(2);
  });

  it('[BDD:EMAIL-SUBMIT-010] shows the error at once when the page cannot connect', async () => {
    await visitor.context.setOffline(true);
    await visitor.submit('priya@acme.com');
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
  });

  it('[BDD:EMAIL-SUBMIT-011] ignores a result that arrives after the error message', async () => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    const submission = await held.next();
    const result = await submission.fetch();
    expect(await result.json()).toEqual({ result: 'SAVED' });
    await visitor.pass(2000);
    expect(await visitor.shownMessage()).toBe(MESSAGE.error);

    const arrived = visitor.page.waitForEvent('requestfinished');
    await submission.fulfill({ response: result });
    await arrived;
    await visitor.settle();

    expect(await visitor.shownMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
  });

  it('[BDD:EMAIL-SUBMIT-012] shows the duplicate message on a retry after a save without an answer in time', async () => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    const submission = await held.next();
    await submission.fetch();
    await visitor.pass(2000);
    expect(await visitor.shownMessage()).toBe(MESSAGE.error);
    expect(await database.addresses()).toEqual(['priya@acme.com']);

    await submission.abort();
    await held.stop();
    await visitor.submit('priya@acme.com');

    expect(await visitor.messageAfter(MESSAGE.error)).toBe(MESSAGE.duplicate);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it.each([['the Enter button'], ['the keyboard Enter key while the field has focus']])(
    '[BDD:EMAIL-SUBMIT-013] ignores another press of %s while a submission is waiting',
    async (control) => {
      const held = await visitor.holdSubmissions();
      await visitor.submitWithKeyboard('priya@acme.com');
      const submission = await held.next();
      expect(await visitor.shownMessage()).toBe('');

      if (control === 'the Enter button') {
        await visitor.button.click();
        await visitor.field.focus();
      } else {
        expect(await visitor.fieldHasFocus()).toBe(true);
        await visitor.page.keyboard.press('Enter');
      }
      await visitor.page.keyboard.type('x');
      await visitor.page.keyboard.press('Backspace');
      await visitor.settle();
      expect(await visitor.isLocked()).toBe(true);
      expect(await visitor.entry()).toBe('priya@acme.com');
      expect(visitor.submissions()).toHaveLength(1);

      await submission.continue();
      expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
      expect(await visitor.isLocked()).toBe(false);
      expect(visitor.submissions()).toHaveLength(1);
      expect(await database.addresses()).toEqual(['priya@acme.com']);
    },
  );

  it('[BDD:EMAIL-SUBMIT-014] removes the previous message when a new submission starts', async () => {
    await visitor.submit('omar@acme');
    expect(await visitor.nextMessage()).toBe(MESSAGE.invalid);

    const held = await visitor.holdSubmissions();
    await visitor.submit('omar@acme.com');
    const submission = await held.next();
    expect(await visitor.shownMessage()).toBe('');
    await visitor.pass(1999);
    expect(await visitor.shownMessage()).toBe('');

    await submission.continue();
    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
  });

  it('[BDD:EMAIL-SUBMIT-019] shows the error at once when the connection drops after the save', async () => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    const submission = await held.next();
    await submission.fetch();
    expect(await database.addresses()).toEqual(['priya@acme.com']);
    expect(await visitor.shownMessage()).toBe('');
    await submission.abort('connectionreset');

    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');

    await held.stop();
    await visitor.submit('priya@acme.com');
    expect(await visitor.messageAfter(MESSAGE.error)).toBe(MESSAGE.duplicate);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it('[BDD:EMAIL-SUBMIT-021] keeps a late result away from a newer submission', async () => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    const first = await held.next();
    await visitor.pass(2000);
    expect(await visitor.shownMessage()).toBe(MESSAGE.error);
    await visitor.submit('omar@acme.com');
    const second = await held.next();

    const arrived = visitor.page.waitForEvent('requestfinished');
    await first.fulfill({ json: { result: 'SAVED' } });
    await arrived;
    await visitor.settle();
    expect(await visitor.shownMessage()).toBe('');
    expect(await visitor.entry()).toBe('omar@acme.com');
    expect(await visitor.isLocked()).toBe(true);

    await visitor.pass(1999);
    await second.fulfill({ json: { result: 'DUPLICATE' } });
    expect(await visitor.nextMessage()).toBe(MESSAGE.duplicate);
    expect(await visitor.entry()).toBe('omar@acme.com');
  });

  it.each([
    ['an error status', { status: 502, body: 'Bad gateway' }],
    ['an unreadable answer', { status: 200, body: '<html>' }],
    ['an unknown result', { status: 200, json: { result: 'MAYBE' } }],
  ])('shows the error at once for %s (ES2-01)', async (_name, answer) => {
    const held = await visitor.holdSubmissions();
    await visitor.submit('priya@acme.com');
    await (await held.next()).fulfill(answer);
    expect(await visitor.nextMessage()).toBe(MESSAGE.error);
    expect(await visitor.entry()).toBe('priya@acme.com');
    expect(await visitor.isLocked()).toBe(false);
  });
});
