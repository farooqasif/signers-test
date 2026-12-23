import type { EmailAddress } from './email-address';

/** One saved email address with its submission date and time. Never changes. */
export class SubmissionRecord {
  private readonly time: number;

  private constructor(
    readonly emailAddress: EmailAddress,
    submittedAt: Date,
  ) {
    this.time = submittedAt.getTime();
    Object.freeze(this);
  }

  static create(emailAddress: EmailAddress, submittedAt: Date): SubmissionRecord {
    return new SubmissionRecord(emailAddress, submittedAt);
  }

  get submittedAt(): Date {
    return new Date(this.time);
  }
}
