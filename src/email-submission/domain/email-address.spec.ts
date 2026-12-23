import { EmailAddress } from './email-address';

const parsed = (entry: string): EmailAddress => {
  const result = EmailAddress.parse(entry);
  if (typeof result === 'string') throw new Error(`expected an address, got ${result}`);
  return result;
};

const WHITESPACE = [
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004,
  0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff,
].map((code) => [`U+${code.toString(16)}`, String.fromCharCode(code)]);

const NOT_WHITESPACE = [0x85, 0x180e, 0x200b, 0x200c, 0x200d, 0x2060].map((code) => [
  `U+${code.toString(16)}`,
  String.fromCharCode(code),
]);

describe('EmailAddress', () => {
  describe('trimming (BR-05, BR-21)', () => {
    it.each(WHITESPACE)('removes %s around the entry', (_name, character) => {
      expect(parsed(`${character}priya@acme.com${character}${character}`).value).toBe('priya@acme.com');
    });

    it.each(NOT_WHITESPACE)('keeps %s, which is not whitespace', (_name, character) => {
      expect(parsed(`${character}priya@acme.com`).value).toBe(`${character}priya@acme.com`);
    });
  });

  describe('empty entries (BR-06)', () => {
    it.each([[''], ['  '], ['\t\u00a0'], ['\ufeff']])('rejects %j as empty', (entry) => {
      expect(EmailAddress.parse(entry)).toBe('EMPTY');
    });
  });

  describe('format rule (BR-07)', () => {
    it.each([
      ['no "@"', 'omar.acme.com'],
      ['two "@" together', 'omar@@acme.com'],
      ['two "@" apart', 'omar@acme.com@acme.com'],
      ['nothing before the "@"', '@acme.com'],
      ['no domain', 'omar@'],
      ['no dot in the domain', 'omar@acme'],
      ['empty part between dots', 'omar@acme..com'],
      ['domain starts with a dot', 'omar@.com'],
      ['domain ends with a dot', 'omar@acme.com.'],
      ['domain is one dot', 'omar@.'],
      ['comma before the "@"', 'omar,ali@acme.com'],
      ['semicolon before the "@"', 'omar;ali@acme.com'],
      ['comma in the domain', 'omar@acme.com,priya'],
      ['semicolon in the domain', 'omar@acme.com;priya'],
    ])('rejects %s', (_reason, entry) => {
      expect(EmailAddress.parse(entry)).toBe('INVALID_FORMAT');
    });

    it.each(WHITESPACE)('rejects %s inside the entry (BR-21)', (_name, character) => {
      expect(EmailAddress.parse(`omar${character}ali@acme.com`)).toBe('INVALID_FORMAT');
      expect(EmailAddress.parse(`omar@ac${character}me.com`)).toBe('INVALID_FORMAT');
    });

    it.each([['a@b.c'], ['omar@mail.acme.co.uk'], ['omar.ali+test@acme.com'], ['omar\u200bali@acme.com']])(
      'accepts %j unchanged',
      (entry) => {
        expect(parsed(entry).value).toBe(entry);
      },
    );

    it('has no length rule', () => {
      const entry = `${'a'.repeat(50_000)}@acme.com`;
      expect(parsed(entry).value).toBe(entry);
    });
  });

  describe('equality (BR-08)', () => {
    it('keeps the typed case but compares in lower case', () => {
      const address = parsed('Priya@Acme.com');
      expect(address.value).toBe('Priya@Acme.com');
      expect(address.comparisonKey).toBe('priya@acme.com');
      expect(address.equals(parsed('pRIYA@acme.COM'))).toBe(true);
      expect(address.equals(parsed('omar@acme.com'))).toBe(false);
    });

    it('does no case folding or Unicode normalisation', () => {
      expect(parsed('stra\u00dfe@acme.com').equals(parsed('STRASSE@acme.com'))).toBe(false);
      expect(parsed('jos\u00e9@acme.com').equals(parsed('jose\u0301@acme.com'))).toBe(false);
    });
  });
});
