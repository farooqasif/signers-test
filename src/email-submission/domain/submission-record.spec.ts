import { EmailAddress } from './email-address';
import { SubmissionRecord } from './submission-record';

describe('SubmissionRecord (BR-11)', () => {
  const address = EmailAddress.parse('Priya@Acme.com') as EmailAddress;

  it('holds the address as typed and the time of saving', () => {
    const record = SubmissionRecord.create(address, new Date('2026-12-23T09:30:00Z'));
    expect(record.emailAddress.value).toBe('Priya@Acme.com');
    expect(record.submittedAt.toISOString()).toBe('2026-12-23T09:30:00.000Z');
  });

  it('cannot be changed, not even through the date it was made from', () => {
    const time = new Date('2026-12-23T09:30:00Z');
    const record = SubmissionRecord.create(address, time);
    time.setFullYear(2000);
    record.submittedAt.setFullYear(2001);
    expect(record.submittedAt.toISOString()).toBe('2026-12-23T09:30:00.000Z');
    expect(Object.isFrozen(record)).toBe(true);
  });
});
