import { SubmissionResult } from '../../domain/submission-result';
import { type Answer, PageController, type PageView, sendEntry } from './page-controller';

const ERROR = 'Something went wrong. Please try again.';

class FakeView implements PageView {
  entry = '';
  message = '';
  locked = false;
  readEntry = () => this.entry;
  clearEntry = () => void (this.entry = '');
  setLocked = (locked: boolean) => void (this.locked = locked);
  showMessage = (text: string) => void (this.message = text);
}

/** A send function whose answers the test gives by hand. */
function manualSend() {
  const calls: { entry: string; answer: (value: Answer) => void; fail: () => void }[] = [];
  const send = (entry: string) =>
    new Promise<Answer>((resolve, reject) => {
      calls.push({ entry, answer: resolve, fail: () => reject(new TypeError('Failed to fetch')) });
    });
  return { calls, send };
}

describe('PageController', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const settle = () => jest.advanceTimersByTimeAsync(0);
  const open = () => {
    const view = new FakeView();
    const { calls, send } = manualSend();
    return { view, calls, page: new PageController(view, send) };
  };

  it('sends the entry exactly as typed, even when it is empty or invalid', () => {
    const { view, calls, page } = open();
    view.entry = '  omar@acme\t';
    page.submit();
    expect(calls.map(({ entry }) => entry)).toEqual(['  omar@acme\t']);
  });

  it.each([
    ['SAVED', 'Thank you. Your email has been submitted.', ''],
    ['EMPTY', 'Please enter your email address.', 'typed'],
    ['INVALID_FORMAT', 'Please enter a valid email address.', 'typed'],
    ['DUPLICATE', 'This email has already been submitted.', 'typed'],
    ['FAILED', ERROR, 'typed'],
  ] as const)('shows the message for %s and clears the field only when saved (BR-15)', async (result, message, left) => {
    const { view, calls, page } = open();
    view.entry = 'typed';
    page.submit();
    expect(view).toMatchObject({ locked: true, message: '', entry: 'typed' });
    calls[0].answer(result);
    await settle();
    expect(view).toMatchObject({ locked: false, message, entry: left });
  });

  it('removes the previous message when a submission starts (BR-23)', () => {
    const { view, page } = open();
    view.message = 'Please enter a valid email address.';
    page.submit();
    expect(view.message).toBe('');
  });

  it('ignores presses while waiting, and accepts them again after the message (BR-20)', async () => {
    const { calls, page } = open();
    page.submit();
    page.submit();
    page.submit();
    expect(calls).toHaveLength(1);
    calls[0].answer('EMPTY');
    await settle();
    page.submit();
    expect(calls).toHaveLength(2);
  });

  it('shows the error 2 seconds after the press, not earlier (BR-16)', async () => {
    const { view, page } = open();
    view.entry = 'priya@acme.com';
    page.submit();
    await jest.advanceTimersByTimeAsync(1999);
    expect(view).toMatchObject({ locked: true, message: '' });
    await jest.advanceTimersByTimeAsync(1);
    expect(view).toMatchObject({ locked: false, message: ERROR, entry: 'priya@acme.com' });
  });

  it('shows the error at once when the connection fails (BR-22)', async () => {
    const { view, calls, page } = open();
    view.entry = 'priya@acme.com';
    page.submit();
    calls[0].fail();
    await settle();
    expect(view).toMatchObject({ locked: false, message: ERROR, entry: 'priya@acme.com' });
  });

  it('ignores a result that arrives after the error (BR-19)', async () => {
    const { view, calls, page } = open();
    view.entry = 'priya@acme.com';
    page.submit();
    await jest.advanceTimersByTimeAsync(2000);
    calls[0].answer('SAVED');
    await settle();
    expect(view).toMatchObject({ locked: false, message: ERROR, entry: 'priya@acme.com' });
  });

  it('ignores the late result of an earlier submission while a newer one waits (BR-19)', async () => {
    const { view, calls, page } = open();
    page.submit();
    await jest.advanceTimersByTimeAsync(2000);
    view.entry = 'omar@acme.com';
    page.submit();
    calls[0].answer('SAVED');
    await settle();
    expect(view).toMatchObject({ locked: true, message: '', entry: 'omar@acme.com' });
    calls[1].answer('DUPLICATE');
    await settle();
    expect(view).toMatchObject({ locked: false, message: 'This email has already been submitted.' });
  });

  it('does not let the time limit of an answered submission end a newer one', async () => {
    const { view, calls, page } = open();
    page.submit();
    await jest.advanceTimersByTimeAsync(1500);
    calls[0].answer('EMPTY');
    await settle();
    page.submit();
    await jest.advanceTimersByTimeAsync(1999);
    expect(view).toMatchObject({ locked: true, message: '' });
    await jest.advanceTimersByTimeAsync(1);
    expect(view.message).toBe(ERROR);
  });
});

describe('sendEntry (ES2-01)', () => {
  const answering = (status: number, body: string) =>
    jest.fn<Promise<Response>, Parameters<typeof fetch>>(async () => new Response(body, { status }));

  it('sends the entry in the body, never in the URL', async () => {
    const fetch = answering(200, '{"result":"SAVED"}');
    await sendEntry(fetch, 'priya@acme.com');
    expect(fetch).toHaveBeenCalledWith('/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"entry":"priya@acme.com"}',
    });
  });

  it.each(Object.values(SubmissionResult))('passes on the result %s', async (result) => {
    await expect(sendEntry(answering(200, JSON.stringify({ result })), 'x')).resolves.toBe(result);
  });

  it.each([
    ['an error status', 500, '{"result":"SAVED"}'],
    ['a refused request', 413, ''],
    ['another success status', 201, '{"result":"SAVED"}'],
    ['an unreadable answer', 200, '<html>'],
    ['an empty answer', 200, ''],
    ['an answer that is null', 200, 'null'],
    ['an answer without a result', 200, '{}'],
    ['an unknown result', 200, '{"result":"MAYBE"}'],
    ['a result that is a built-in property name', 200, '{"result":"toString"}'],
  ])('treats %s as FAILED', async (_name, status, body) => {
    await expect(sendEntry(answering(status, body), 'x')).resolves.toBe('FAILED');
  });

  it('lets a failed connection reject', async () => {
    const fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(sendEntry(fetch, 'x')).rejects.toThrow(TypeError);
  });
});
