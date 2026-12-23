# Email Submission Domain Model

**Draft.** Not approved. Items marked `[OPEN]` wait for Farooq (PM).

## SubmissionRecord (Aggregate Root)

```typescript
class SubmissionRecord {
  readonly emailAddress: EmailAddress; // As typed after trimming; case kept
  readonly submittedAt: Date;          // Server clock, UTC, at the moment of saving

  static create(emailAddress: EmailAddress, submittedAt: Date): SubmissionRecord;
}
```

- Immutable: there is no update operation.
- Unique by `emailAddress.comparisonKey`.

## Type Aliases (colocated with aggregate — NOT VO classes)

```typescript
type ComparisonKey = string; // Derived by EmailAddress, so it needs no rules of its own
```

## Value Objects (true VOs — carry validation/behaviour/equality)

```typescript
class EmailAddress {
  readonly value: string; // Trimmed, case unchanged

  // Trims the entry, then applies the format rule.
  static parse(entry: string): EmailAddress | 'EMPTY' | 'INVALID_FORMAT';

  get comparisonKey(): ComparisonKey;     // value in lower case, independent of locale
  equals(other: EmailAddress): boolean;   // Compares comparison keys
}
```

Invariants:

- Not empty after trimming.
- Exactly one "@", with at least one character before it.
- The domain has at least one dot, and every part between, before and after the dots is non-empty. [OPEN] OI-2: rejecting a dot at the start or end is a proposed reading of REQ-19.
- No spaces, commas or semicolons.
- No length limit.
- [OPEN] G2, proposed: "spaces" means every whitespace character, for both trimming and the format rule. If Farooq rejects this, only the space character (U+0020) counts.

## Ports

| Name | Direction | Purpose | Contract |
|---|---|---|---|
| `SubmitEntry` | INBOUND | Check one entry, save it if it is new, and return the result | `submit(entry: string): Promise<SubmissionResult>`; exposed as `POST /submissions` (see HTTP Contract) |
| `SubmissionRecordRepository` | OUTBOUND | Look up and save submission records in this context's own table | `exists(address: EmailAddress): Promise<boolean>` and `saveIfNew(record: SubmissionRecord): Promise<'SAVED' or 'ALREADY_STORED'>`; both reject when the table cannot be used |
| `Clock` | OUTBOUND | Give the server date and time in UTC | `now(): Date` |

### HTTP Contract

- `GET /` returns the page.
- `POST /submissions` takes JSON `{ "entry": string }` and returns status 200 with JSON `{ "result": SubmissionResult }`.
- The entry travels in the body, never in the URL, so it does not reach access logs.
- The page treats any other status, an unreadable body or a failed connection as `FAILED`.

## Enums

```typescript
enum SubmissionResult {
  SAVED = 'SAVED',
  EMPTY = 'EMPTY',
  INVALID_FORMAT = 'INVALID_FORMAT',
  DUPLICATE = 'DUPLICATE',
  FAILED = 'FAILED',
}
// One result per submission. It is final and not stored, so it has no transitions.
```

## Page States

| State | Entered when | Field and button |
|---|---|---|
| Ready | The page opens, or a message is showing | Both usable |
| Waiting | A submission is sent; any earlier message is removed ([OPEN] OI-2, proposed) | [OPEN] OI-1, proposed: field locked, further presses do nothing |

- Waiting ends when a result arrives, the connection fails ([OPEN] OI-2, proposed), or 2 seconds have passed since the press, whichever is first.
- [OPEN] G1, proposed: each submission can end Waiting once. A result that arrives later is ignored, even if a newer submission is waiting.

## Sequelize Models (Table Definitions)

⚠️ The one table, `submission_records`, lives in the `public` schema. The POC has no tenants, so there are no tenant schemas and no tenant context.

### `submission_records`

| Column | Type | Constraints |
|---|---|---|
| `comparison_key` | TEXT | PRIMARY KEY; the email address in lower case |
| `email_address` | TEXT | NOT NULL; as typed after trimming |
| `submitted_at` | TIMESTAMPTZ | NOT NULL; UTC |

Indexes: the primary key only. Sequelize's automatic `createdAt` and `updatedAt` columns are off.

## Design Decisions

- **The primary key enforces one record per address.** A check followed by a save cannot stop two simultaneous submissions; the database can. `saveIfNew` returns `ALREADY_STORED` on a key conflict, and the service turns that into `DUPLICATE`.
- **The duplicate check still runs before the save.** The PRD lists a failed check and a failed save as separate cases.
- **Only the system applies the checks.** The page sends every entry, including an empty one, so the rules exist in one place.
- **The page owns the 2-second limit.** Only the page knows when the visitor pressed the button or key and whether a result arrived.
- **The field is a plain text input with an email keyboard hint.** Browsers trim and validate `type="email"` fields themselves, which could change the kept entry or show a built-in message.
- **Failures are logged without the entry or the email address.** Database errors can quote the conflicting value, so the raw error text is not logged. [OPEN] OI-2, proposed.
- **No length limit.** The PRD sets none. If the table refuses a very long address, the visitor sees the error message.
