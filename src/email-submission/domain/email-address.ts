/** An email address in lower case. Two addresses with the same key are the same address. */
export type ComparisonKey = string;

// `\s` and trim() use the same whitespace characters (domain-model.md, Whitespace).
const LOCAL_PART = /^[^\s,;@]+$/;
const DOMAIN_PART = /^[^\s,;@.]+$/;

export class EmailAddress {
  private constructor(readonly value: string) {}

  static parse(entry: string): EmailAddress | 'EMPTY' | 'INVALID_FORMAT' {
    const value = entry.trim();
    if (value === '') return 'EMPTY';
    return EmailAddress.hasValidFormat(value) ? new EmailAddress(value) : 'INVALID_FORMAT';
  }

  get comparisonKey(): ComparisonKey {
    return this.value.toLowerCase();
  }

  equals(other: EmailAddress): boolean {
    return this.comparisonKey === other.comparisonKey;
  }

  private static hasValidFormat(value: string): boolean {
    const [local, domain, ...rest] = value.split('@');
    if (domain === undefined || rest.length > 0 || !LOCAL_PART.test(local)) return false;
    const parts = domain.split('.');
    return parts.length >= 2 && parts.every((part) => DOMAIN_PART.test(part));
  }
}
