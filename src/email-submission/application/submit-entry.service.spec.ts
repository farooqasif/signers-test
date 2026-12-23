import type { Clock } from '../domain/ports/clock';
import type { FailureLog, FailureLogEntry } from '../domain/ports/failure-log';
import {
  type SaveOutcome,
  StorageFailure,
  type SubmissionRecordRepository,
} from '../domain/ports/submission-record.repository';
import type { SubmissionRecord } from '../domain/submission-record';
import { SubmissionResult } from '../domain/submission-result';
import { SubmitEntryService } from './submit-entry.service';

const NOW = new Date('2026-12-23T09:30:00Z');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const never = <T>(): Promise<T> => new Promise<T>(() => undefined);

class FakeRepository implements SubmissionRecordRepository {
  readonly saved = new Map<string, SubmissionRecord>();
  exists = jest.fn(async (address: { comparisonKey: string }): Promise<boolean> =>
    this.saved.has(address.comparisonKey),
  );
  saveIfNew = jest.fn(async (record: SubmissionRecord): Promise<SaveOutcome> => {
    if (this.saved.has(record.emailAddress.comparisonKey)) return 'ALREADY_STORED';
    this.saved.set(record.emailAddress.comparisonKey, record);
    return 'SAVED';
  });
}

describe('SubmitEntryService', () => {
  let repository: FakeRepository;
  let failures: FailureLogEntry[];
  let service: SubmitEntryService;

  beforeEach(() => {
    repository = new FakeRepository();
    failures = [];
    const clock: Clock = { now: () => NOW };
    const failureLog: FailureLog = { record: (entry) => void failures.push(entry) };
    service = new SubmitEntryService(repository, clock, failureLog);
  });

  it('saves a new address with the server time (BR-11)', async () => {
    await expect(service.submit(' Priya@Acme.com ')).resolves.toBe(SubmissionResult.SAVED);
    const record = repository.saved.get('priya@acme.com');
    expect(record?.emailAddress.value).toBe('Priya@Acme.com');
    expect(record?.submittedAt).toEqual(NOW);
    expect(failures).toEqual([]);
  });

  it.each([
    ['', SubmissionResult.EMPTY],
    ['omar@acme', SubmissionResult.INVALID_FORMAT],
  ])('answers %j with %s before any database step, and logs nothing (BR-12)', async (entry, result) => {
    await expect(service.submit(entry)).resolves.toBe(result);
    expect(repository.exists).not.toHaveBeenCalled();
    expect(repository.saveIfNew).not.toHaveBeenCalled();
    expect(failures).toEqual([]);
  });

  it('answers DUPLICATE from the check, without trying to save (BR-08, BR-12)', async () => {
    await service.submit('priya@acme.com');
    repository.saveIfNew.mockClear();
    await expect(service.submit('PRIYA@acme.com')).resolves.toBe(SubmissionResult.DUPLICATE);
    expect(repository.saveIfNew).not.toHaveBeenCalled();
    expect(failures).toEqual([]);
  });

  it('answers DUPLICATE when another submission saved the address after the check (BR-10)', async () => {
    repository.exists.mockResolvedValue(false);
    const results = await Promise.all([service.submit('priya@acme.com'), service.submit('PRIYA@acme.com')]);
    expect(results.sort()).toEqual([SubmissionResult.DUPLICATE, SubmissionResult.SAVED]);
    expect(repository.saved.size).toBe(1);
  });

  describe('failures (BR-13, BR-26)', () => {
    it('stops when the check fails', async () => {
      repository.exists.mockRejectedValue(new StorageFailure('42501'));
      await expect(service.submit('priya@acme.com')).resolves.toBe(SubmissionResult.FAILED);
      expect(repository.saveIfNew).not.toHaveBeenCalled();
      expect(failures).toEqual([{ time: NOW, step: 'lookup', code: '42501', requestId: expect.stringMatching(UUID) }]);
    });

    it('fails when the save fails', async () => {
      repository.saveIfNew.mockRejectedValue(new StorageFailure('ECONNRESET'));
      await expect(service.submit('priya@acme.com')).resolves.toBe(SubmissionResult.FAILED);
      expect(failures).toEqual([
        { time: NOW, step: 'save', code: 'ECONNRESET', requestId: expect.stringMatching(UUID) },
      ]);
    });

    it('logs an unexpected error as UNKNOWN, without its text', async () => {
      repository.saveIfNew.mockRejectedValue(new Error('broken for priya@acme.com'));
      await expect(service.submit('priya@acme.com')).resolves.toBe(SubmissionResult.FAILED);
      expect(failures.map(({ step, code }) => ({ step, code }))).toEqual([{ step: 'save', code: 'UNKNOWN' }]);
      expect(JSON.stringify(failures)).not.toContain('priya');
    });

    it('uses a new request ID for each submission', async () => {
      repository.exists.mockRejectedValue(new StorageFailure('42501'));
      await service.submit('priya@acme.com');
      await service.submit('priya@acme.com');
      expect(new Set(failures.map(({ requestId }) => requestId)).size).toBe(2);
    });
  });

  describe('the 2-second limit (BR-25)', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const settledAfter = async (promise: Promise<SubmissionResult>) => {
      let result: SubmissionResult | 'WAITING' = 'WAITING';
      void promise.then((value) => (result = value));
      await jest.advanceTimersByTimeAsync(1999);
      expect(result).toBe('WAITING');
      await jest.advanceTimersByTimeAsync(1);
      return result;
    };

    it('stops waiting for the check and never starts the save', async () => {
      let answer: (found: boolean) => void = () => undefined;
      repository.exists.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      expect(await settledAfter(service.submit('priya@acme.com'))).toBe(SubmissionResult.FAILED);
      answer(false);
      await jest.advanceTimersByTimeAsync(5000);
      expect(repository.saveIfNew).not.toHaveBeenCalled();
      expect(failures.map(({ step, code }) => ({ step, code }))).toEqual([{ step: 'lookup', code: 'TIMEOUT' }]);
    });

    it('stops waiting for the save', async () => {
      repository.saveIfNew.mockReturnValue(never());
      expect(await settledAfter(service.submit('priya@acme.com'))).toBe(SubmissionResult.FAILED);
      expect(failures.map(({ step, code }) => ({ step, code }))).toEqual([{ step: 'save', code: 'TIMEOUT' }]);
    });

    it('counts the check and the save together', async () => {
      repository.exists.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(false), 1500)),
      );
      repository.saveIfNew.mockReturnValue(never());
      expect(await settledAfter(service.submit('priya@acme.com'))).toBe(SubmissionResult.FAILED);
      expect(repository.saveIfNew).toHaveBeenCalledTimes(1);
    });

    it('starts no save when the check answers after the limit but before the timer ran', async () => {
      const start = performance.now();
      const passed = jest.spyOn(performance, 'now').mockReturnValue(start);
      repository.exists.mockImplementation(async () => {
        passed.mockReturnValue(start + 2000);
        return false;
      });
      await expect(service.submit('priya@acme.com')).resolves.toBe(SubmissionResult.FAILED);
      expect(repository.saveIfNew).not.toHaveBeenCalled();
      expect(failures.map(({ step, code }) => ({ step, code }))).toEqual([{ step: 'lookup', code: 'TIMEOUT' }]);
      passed.mockRestore();
    });

    it('discards a failure that comes after the limit: one log entry, nothing unhandled (ES2-04)', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      let fail: (error: Error) => void = () => undefined;
      repository.saveIfNew.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
      expect(await settledAfter(service.submit('priya@acme.com'))).toBe(SubmissionResult.FAILED);
      fail(new StorageFailure('57014'));
      jest.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));
      process.off('unhandledRejection', unhandled);
      expect(unhandled).not.toHaveBeenCalled();
      expect(failures).toHaveLength(1);
    });

    it('leaves no timer behind when the database answers in time', async () => {
      await service.submit('priya@acme.com');
      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
