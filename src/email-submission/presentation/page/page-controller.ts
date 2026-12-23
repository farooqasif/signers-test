const RESULT_LIMIT_MS = 2000;

const MESSAGES = {
  SAVED: 'Thank you. Your email has been submitted.',
  EMPTY: 'Please enter your email address.',
  INVALID_FORMAT: 'Please enter a valid email address.',
  DUPLICATE: 'This email has already been submitted.',
  FAILED: 'Something went wrong. Please try again.',
} as const;

export type Answer = keyof typeof MESSAGES;

export interface PageView {
  readEntry(): string;
  clearEntry(): void;
  setLocked(locked: boolean): void;
  /** An empty text removes the message. */
  showMessage(text: string): void;
}

/** The page's two states, Ready and Waiting, and what ends Waiting. */
export class PageController {
  /** The submission the page is waiting for, or null when the page is Ready. */
  private waitingFor: symbol | null = null;

  constructor(
    private readonly view: PageView,
    private readonly send: (entry: string) => Promise<Answer>,
  ) {}

  submit(): void {
    if (this.waitingFor !== null) return;
    const submission = Symbol('submission');
    this.waitingFor = submission;
    this.view.showMessage('');
    this.view.setLocked(true);

    const timer = setTimeout(() => finish('FAILED'), RESULT_LIMIT_MS);
    const finish = (answer: Answer): void => {
      // A late answer is ignored, also while a newer submission is waiting.
      if (this.waitingFor !== submission) return;
      clearTimeout(timer);
      this.waitingFor = null;
      if (answer === 'SAVED') this.view.clearEntry();
      this.view.setLocked(false);
      this.view.showMessage(MESSAGES[answer]);
    };

    this.send(this.view.readEntry()).then(finish, () => finish('FAILED'));
  }
}

/** Sends the entry. Any answer the page cannot use counts as FAILED; a failed connection rejects. */
export async function sendEntry(fetchFromSystem: typeof fetch, entry: string): Promise<Answer> {
  const response = await fetchFromSystem('/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entry }),
  });
  if (response.status !== 200) return 'FAILED';
  const answer: unknown = await response.json().catch(() => null);
  const result = typeof answer === 'object' && answer !== null && 'result' in answer ? answer.result : null;
  return isAnswer(result) ? result : 'FAILED';
}

function isAnswer(value: unknown): value is Answer {
  return typeof value === 'string' && Object.keys(MESSAGES).includes(value);
}
