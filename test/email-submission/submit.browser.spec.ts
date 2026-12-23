import { type Browser, chromium } from 'playwright';

import { RunningApplication } from '../support/application';
import { TestDatabase } from '../support/database';
import { EntryPage, MESSAGE } from '../support/entry-page';

describe('Submit an email address', () => {
  let browser: Browser;
  let database: TestDatabase;
  let application: RunningApplication;
  let visitor: EntryPage;

  beforeAll(async () => {
    [browser, database] = await Promise.all([chromium.launch(), TestDatabase.create()]);
    application = await RunningApplication.start(database.appUrl);
  });
  beforeEach(() => database.reset());
  afterEach(() => visitor?.close());
  afterAll(async () => {
    await browser?.close();
    await application?.stop();
    await database?.close();
  });

  it('[BDD:EMAIL-SUBMIT-001] shows only what is needed to submit', async () => {
    visitor = await EntryPage.open(browser, application.url);

    expect(await visitor.heading.allTextContents()).toEqual(['Enter your email']);
    expect(await visitor.field.getAttribute('placeholder')).toBe('name@example.com');
    expect(await visitor.field.isVisible()).toBe(true);
    expect(await visitor.entry()).toBe('');
    expect(await visitor.button.allTextContents()).toEqual(['Enter']);
    const [field, button] = [await visitor.field.boundingBox(), await visitor.button.boundingBox()];
    expect(button!.y).toBeGreaterThanOrEqual(field!.y + field!.height);
    const controls = visitor.page.locator('input, button, select, textarea, a, [contenteditable], [tabindex]');
    expect(await controls.count()).toBe(2);
  });

  it('[BDD:EMAIL-SUBMIT-002] saves a new address with the Enter button', async () => {
    visitor = await EntryPage.open(browser, application.url);
    await visitor.page.evaluate(() => Object.assign(window, { samePage: true }));
    await visitor.field.fill('priya@acme.com');

    const press = performance.now();
    await visitor.button.click();
    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(performance.now() - press).toBeLessThan(2000);

    expect(await database.addresses()).toEqual(['priya@acme.com']);
    expect(await visitor.entry()).toBe('');
    expect(await visitor.page.evaluate(() => 'samePage' in window)).toBe(true);
    expect(visitor.page.url()).toBe(`${application.url}/`);
  });

  it('[BDD:EMAIL-SUBMIT-003] saves a new address with the keyboard Enter key', async () => {
    visitor = await EntryPage.open(browser, application.url);
    await visitor.field.click();
    await visitor.page.keyboard.type('priya@acme.com');
    expect(await visitor.fieldHasFocus()).toBe(true);

    await visitor.page.keyboard.press('Enter');

    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it('[BDD:EMAIL-SUBMIT-004] needs no sign-in', async () => {
    visitor = await EntryPage.open(browser, application.url);
    expect(await visitor.context.cookies()).toEqual([]);

    await visitor.submit('priya@acme.com');

    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
    const answers = await Promise.all(visitor.requests.map((request) => request.response()));
    expect(answers.map((answer) => answer?.status())).toEqual(answers.map(() => 200));
    expect(visitor.page.url()).toBe(`${application.url}/`);
    expect(await visitor.page.locator('input').count()).toBe(1);
    expect(await visitor.page.getByText(/sign in|log in|password/i).count()).toBe(0);
  });

  it('[BDD:EMAIL-SUBMIT-005] removes spaces around the entry', async () => {
    visitor = await EntryPage.open(browser, application.url);
    await visitor.submit(' priya@acme.com  ');
    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it('[BDD:EMAIL-SUBMIT-015] sends the address nowhere else', async () => {
    const own = await RunningApplication.start(database.appUrl);
    try {
      visitor = await EntryPage.open(browser, own.url);
      await visitor.submit('priya@acme.com');
      expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
      expect(await database.addresses()).toEqual(['priya@acme.com']);

      // The browser talks only to the system, and the system's process only to its database.
      const origins = visitor.requests.map((request) => new URL(request.url())).filter((url) => url.protocol !== 'data:');
      expect(new Set(origins.map((url) => url.origin))).toEqual(new Set([own.url]));
      expect(new Set(own.connections())).toEqual(new Set([new URL(database.appUrl).host]));
    } finally {
      await own.stop();
    }
  });

  it.each([
    ['a tab before', '\tpriya@acme.com'],
    ['a tab and a space after', 'priya@acme.com\t '],
    ['a non-breaking space before', '\u00a0priya@acme.com'],
    ['a byte order mark before', '\ufeffpriya@acme.com'],
  ])('[BDD:EMAIL-SUBMIT-017] removes %s', async (_name, entry) => {
    visitor = await EntryPage.open(browser, application.url);
    await visitor.field.fill(entry);
    expect(await visitor.entry()).toBe(entry);
    await visitor.button.click();
    expect(await visitor.nextMessage()).toBe(MESSAGE.saved);
    expect(await database.addresses()).toEqual(['priya@acme.com']);
  });

  it.each([
    ['has loaded', false],
    ['failed to load', true],
  ])("[BDD:EMAIL-SUBMIT-022] puts no entry in a URL when the page's script %s", async (_state, scriptFails) => {
    visitor = await EntryPage.open(browser, application.url, async (page) => {
      if (scriptFails) await page.route('**/*.js', (route) => route.abort());
    });
    const before = visitor.requests.length;
    await visitor.field.fill('priya@acme.com');

    const pressed = visitor.page.waitForEvent('requestfinished');
    await visitor.button.click();
    await pressed;
    await visitor.page.waitForLoadState();

    // Without the script the browser submits the form itself; that request must be in the list.
    const afterPress = visitor.requests.slice(before);
    expect(afterPress[0].isNavigationRequest()).toBe(scriptFails);
    const urls = [visitor.page.url(), ...visitor.requests.map((request) => request.url())].map(decodeURIComponent);
    for (const url of urls) {
      expect(url).not.toContain('priya');
      expect(url).not.toContain('acme.com');
    }
  });

  it.each([
    [MESSAGE.saved, 'new@acme.com'],
    [MESSAGE.invalid, 'omar@acme'],
    [MESSAGE.duplicate, 'stored@acme.com'],
    [MESSAGE.error, 'priya@acme.com'],
  ])('[BDD:EMAIL-SUBMIT-024] lets the field be used again after "%s"', async (message, entry) => {
    await database.store('stored@acme.com', new Date());
    if (message === MESSAGE.error) await database.refuse('SELECT');
    visitor = await EntryPage.open(browser, application.url);
    await visitor.submitWithKeyboard(entry);
    expect(await visitor.nextMessage()).toBe(message);

    expect(await visitor.fieldHasFocus()).toBe(true);
    const left = await visitor.entry();
    await visitor.page.keyboard.press('End');
    await visitor.page.keyboard.type('x');
    expect(await visitor.entry()).toBe(`${left}x`);
    await visitor.page.keyboard.press('Enter');
    await visitor.settle();
    expect(visitor.submissions().map((request) => request.postDataJSON())).toEqual([{ entry }, { entry: `${left}x` }]);
  });
});
