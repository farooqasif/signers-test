import type { Browser, BrowserContext, Locator, Page, Request, Route } from 'playwright';

export const MESSAGE = {
  saved: 'Thank you. Your email has been submitted.',
  empty: 'Please enter your email address.',
  invalid: 'Please enter a valid email address.',
  duplicate: 'This email has already been submitted.',
  error: 'Something went wrong. Please try again.',
} as const;

const SUBMISSIONS = '**/submissions';

/** The email entry page in a real browser, with its console and its requests recorded. */
export class EntryPage {
  readonly requests: Request[] = [];
  private readonly consoleLines: string[] = [];
  readonly heading: Locator;
  readonly field: Locator;
  readonly button: Locator;
  readonly message: Locator;

  private constructor(
    readonly context: BrowserContext,
    readonly page: Page,
  ) {
    this.heading = page.getByRole('heading');
    this.field = page.getByRole('textbox');
    this.button = page.getByRole('button');
    this.message = page.getByRole('status');
    page.on('request', (request) => this.requests.push(request));
    page.on('console', (line) => this.consoleLines.push(`${line.type()} ${line.text()} ${line.location().url}`));
    page.on('pageerror', (error) => this.consoleLines.push(`pageerror ${error.stack ?? error.message}`));
  }

  /** Opens the shared link in a new browser profile, as a new visitor. */
  static async open(browser: Browser, url: string, prepare?: (page: Page) => Promise<unknown>): Promise<EntryPage> {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const entryPage = new EntryPage(context, page);
    await prepare?.(page);
    await page.goto(url);
    return entryPage;
  }

  /** Opens the page with its clock stopped. Time passes only through `pass`. */
  static async openWithStoppedClock(browser: Browser, url: string): Promise<EntryPage> {
    const entryPage = await EntryPage.open(browser, url, (page) => page.clock.install({ time: 0 }));
    await entryPage.page.clock.pauseAt(3_600_000);
    return entryPage;
  }

  async pass(milliseconds: number): Promise<void> {
    await this.page.clock.runFor(milliseconds);
  }

  /** Types the entry over what is in the field and presses the Enter button. */
  async submit(entry: string): Promise<void> {
    await this.field.fill(entry);
    await this.button.click();
  }

  async submitWithKeyboard(entry: string): Promise<void> {
    await this.field.fill(entry);
    await this.field.press('Enter');
  }

  /** Waits until a message shows and returns it. */
  async nextMessage(limitMs = 5000): Promise<string> {
    for (const end = Date.now() + limitMs; Date.now() < end; ) {
      const text = await this.shownMessage();
      if (text !== '') return text;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return '(no message)';
  }

  /** Waits for the message, which must differ from the one before it, and returns the last one seen. */
  async messageAfter(previous: string, limitMs = 5000): Promise<string> {
    let text = previous;
    for (const end = Date.now() + limitMs; Date.now() < end && (text === previous || text === ''); ) {
      text = await this.shownMessage();
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return text;
  }

  async shownMessage(): Promise<string> {
    return (await this.message.textContent()) ?? '';
  }

  entry(): Promise<string> {
    return this.field.inputValue();
  }

  isLocked(): Promise<boolean> {
    return this.field.evaluate((field: HTMLInputElement) => field.readOnly);
  }

  fieldHasFocus(): Promise<boolean> {
    return this.field.evaluate((field) => document.activeElement === field);
  }

  submissions(): Request[] {
    return this.requests.filter((request) => new URL(request.url()).pathname === '/submissions');
  }

  /** Holds every submission from now on; each one waits in the returned list, oldest first. */
  async holdSubmissions(): Promise<HeldSubmissions> {
    const held = new HeldSubmissions(this);
    await this.page.route(SUBMISSIONS, (route) => held.add(route));
    return held;
  }

  /** Gives the page the time to handle an answer that the browser has already received. */
  async settle(): Promise<void> {
    await this.page.evaluate(() => fetch('/page.js').then((response) => response.text()));
  }

  /** Everything in the browser console. A marker proves that the console is being read. */
  async consoleLog(): Promise<string> {
    const marker = `console-marker-${Math.random()}`;
    await this.page.evaluate((text) => console.debug(text), marker);
    for (const end = Date.now() + 5000; Date.now() < end; ) {
      const log = this.consoleLines.join('\n');
      if (log.includes(marker)) return log;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error('The browser console did not show the marker');
  }

  async close(): Promise<void> {
    await this.context.close();
  }
}

export class HeldSubmissions {
  private readonly routes: Route[] = [];

  constructor(private readonly page: EntryPage) {}

  add(route: Route): void {
    this.routes.push(route);
  }

  /** The next held submission. */
  async next(): Promise<Route> {
    for (const end = Date.now() + 5000; Date.now() < end; ) {
      const route = this.routes.shift();
      if (route) return route;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error('The page sent no submission');
  }

  /** Lets later submissions reach the system directly. */
  async stop(): Promise<void> {
    await this.page.page.unroute(SUBMISSIONS);
  }
}
