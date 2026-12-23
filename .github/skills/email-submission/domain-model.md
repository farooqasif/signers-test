# Email Submission Domain Model

**Draft update, not approved.** Fixes from the spec review of 2026-12-23. Farooq (PM) answered OI-3 to OI-6 on 2026-12-23 (see `status.md` and `decisions.md`). The changed business rules wait for Farooq's approval, and the updated specification waits for Badar (Tech lead) to approve it.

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

  get comparisonKey(): ComparisonKey;     // value.toLowerCase()
  equals(other: EmailAddress): boolean;   // Compares comparison keys
}
```

Invariants:

- Not empty after trimming.
- Exactly one "@", with at least one character before it.
- The domain has at least one dot, does not start or end with a dot, and has no empty part between dots (REQ-19).
- No whitespace, commas or semicolons.
- No length rule. The request size limit still applies (see HTTP Contract).

### Whitespace

Trimming uses `String.prototype.trim()`, and the format rule uses `\s`. Both
use the same JavaScript set of 25 characters (REQ-06, REQ-19):

- U+0009 to U+000D (tab and line breaks), U+0020 (space), U+00A0 (non-breaking space)
- U+1680, U+2000 to U+200A, U+2028, U+2029, U+202F, U+205F, U+3000
- U+FEFF (zero-width no-break space, also the byte order mark)

Not whitespace, so kept as part of the address: U+0085, U+180E, U+200B
(zero-width space), U+200C, U+200D and U+2060.

### Comparison key

- `toLowerCase()` uses Unicode's locale-independent mappings, so the server's language setting has no effect. `toLocaleLowerCase()` is not used, and lower-casing is never left to the database.
- It is not full case folding: "ß" and "SS" stay different.
- There is no Unicode normalisation and no handling of zero-width or look-alike characters. Two addresses that look the same but use different characters are two addresses. For example, "é" as one character and "e" with a combining accent are different.

## Ports

| Name | Direction | Purpose | Contract |
|---|---|---|---|
| `SubmitEntry` | INBOUND | Check one entry, save it if it is new, and return the result | `submit(entry: string): Promise<SubmissionResult>`; exposed as `POST /submissions` (see HTTP Contract) |
| `SubmissionRecordRepository` | OUTBOUND | Look up and save submission records in this context's own table | `exists(address: EmailAddress): Promise<boolean>` and `saveIfNew(record: SubmissionRecord): Promise<'SAVED' or 'ALREADY_STORED'>`; `saveIfNew` returns `ALREADY_STORED` for an existing comparison key without raising a database error; both reject when the database refuses, fails, or does not answer within its time limit. A rejected `saveIfNew` does not prove that nothing was saved |
| `Clock` | OUTBOUND | Give the server date and time in UTC | `now(): Date` |

### HTTP Contract

- `GET /` returns the page.
- `POST /submissions` takes JSON `{ "entry": string }` and returns status 200 with JSON `{ "result": SubmissionResult }`.
- The entry travels in the body, never in the URL, so it does not reach access logs.
- The request body is limited to 100 KB (102,400 bytes, `limit: '100kb'` in the JSON body parser, which is also its default).
- A larger body gets status 413. A body that is not JSON, or whose `entry` is missing or not a string, gets status 400. Both responses have an empty body, nothing is saved, and no part of the request is logged.
- These errors need their own exception filter. The body parser's error object holds the request body, and a JSON error message can quote part of it.
- The page treats any other status, an unreadable body or a failed connection as `FAILED`.
- This includes an entry too large for one request, whatever the entry holds. Farooq (PM) accepted this technical limit (OI-6).
- A failed connection does not prove that nothing was saved: the connection can drop after the entry was sent and saved. The visitor sees the error message, and a retry gets `DUPLICATE`.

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
| Waiting | A submission is sent; any earlier message is removed (REQ-30) | Field read-only, further presses do nothing (REQ-28) |

- Waiting ends when a result arrives, the connection fails (REQ-29), or 2 seconds have passed since the press (REQ-24), whichever is first.
- Each submission can end Waiting once. A result that arrives later is ignored, even if a newer submission is waiting (REQ-27). The page ties each result to the submission that asked for it.
- The field is locked with `readonly`, not `disabled`: a disabled field loses the focus. The button is not disabled either; presses while Waiting are ignored. The page does not move the focus.
- The page writes no entry or email address to the browser console or any other log (REQ-31).

## Time Limits

| Limit | Starts | When reached |
|---|---|---|
| Page: 2 seconds (REQ-24) | At the press | The page shows the error message |
| System: 2 seconds in total (BR-25) | When the system receives the entry | The result is `FAILED`; no further database step starts |

- The system's limit starts later than the page's, so the page has normally shown its error already and ignores this `FAILED` (REQ-27). The system's limit is there to stop requests and connections piling up behind a slow database, not to change what the visitor sees.
- The total covers waiting for a connection, connecting, the duplicate check and the save. The service enforces it.
- These settings stop work that is still running. Each is 2000 ms and applies to one step, so work left over can continue for up to 2 more seconds:

| Setting | Where | Bounds |
|---|---|---|
| `pool.acquire` | Sequelize options (default 60000) | Waiting for a connection from the pool |
| `connectionTimeoutMillis` | Sequelize `dialectOptions` (no limit by default) | Connecting |
| `statement_timeout` | Sequelize `dialectOptions` (no limit by default) | A running statement; the server aborts it |
| `query_timeout` | Sequelize `dialectOptions` (no limit by default) | Waiting for a reply; the statement may keep running in the database |

- A save that hit a limit is not proof that nothing was stored. The save can finish just before it is stopped, or keep running after the system stopped waiting. A retry then gets `DUPLICATE`.

## Keeping Addresses Out of Logs

REQ-31 covers every log written by the page, the system and the database.

**Application**

- Both statements are raw `sequelize.query` calls with the `bind` option, so the values are sent outside the SQL text. Model methods are not used for them: in Sequelize v6 a `where` value and a `bulkCreate` value are written into the SQL text. The `replacements` option does the same.
- Sequelize is created with `logging: false`, because its default writes every query to the console. `logQueryParameters` stays off.
- Error objects, their messages and their stacks are never logged. A Sequelize error carries the SQL and its parameters, and a JSON error can quote the request.

**PostgreSQL**

| Setting | Required | PostgreSQL default | Why |
|---|---|---|---|
| `log_min_error_statement` | `panic` | `error` | Stops the text of failing statements being logged, including ones that time out |
| `log_parameter_max_length_on_error` | `0` | `0` | No parameter values with errors |
| `log_parameter_max_length` | `0` | `-1` (in full) | No parameter values if statement logging is ever turned on |
| `log_error_verbosity` | `terse` | `default` | Leaves out DETAIL, HINT, QUERY and CONTEXT, which can quote values |
| `log_statement` | `none` | `none` | No statement logging |
| `log_min_duration_statement` | `-1` | `-1` | No slow-statement logging |
| `log_min_duration_sample` | `-1` | `-1` | No sampled statements |
| `log_transaction_sample_rate` | `0` | `0` | No sampled transactions |

- Changing these needs a superuser or a role with the `SET` privilege on them, so they are part of setting up the database, not of the application's start-up.
- Extensions that log statements, such as `auto_explain`, are not enabled for this database.

**Page**

- The field has no `name` attribute, so a browser never includes it in a native form submission. The page also always cancels the native submission. If the page's script has not loaded, pressing Enter sends no entry anywhere.

**How it is tested**

- EMAIL-SUBMIT-018 and EMAIL-SUBMIT-020 need a real PostgreSQL with these settings, and the test reads its log. A replaced repository cannot show what the database writes.

## Failure Log

One entry for each failure the system sees, with these fields only:

| Field | Content |
|---|---|
| `time` | Server date and time in UTC |
| `step` | `request`, `lookup`, `save` or `other` |
| `code` | The database's five-character error code, the connection error code, the HTTP status for a refused request, `TIMEOUT`, or `UNKNOWN` |
| `requestId` | A random UUID made by the system for each request; not derived from the entry |

- Empty, invalid and duplicate entries are not failures and are not logged.
- The page writes no log and reports nothing back. A failure only the page sees, such as no connection or an answer that came too late, leaves no record.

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
- **A duplicate save raises no database error.** `saveIfNew` inserts with `ON CONFLICT (comparison_key) DO NOTHING` and reads zero inserted rows as `ALREADY_STORED`. A unique-key violation would make PostgreSQL write the conflicting key, which is the address in lower case, to its own error log, breaking REQ-31 (tech lead review of PRD v1.3.0, note 1).
- **The duplicate check still runs before the save.** The PRD lists a failed check and a failed save as separate cases.
- **Only the system applies the checks.** The page sends every entry, including an empty one, so the rules exist in one place.
- **The page owns the 2-second limit.** Only the page knows when the visitor pressed the button or key and whether a result arrived.
- **The field is a plain text input with an email keyboard hint.** Browsers trim and validate `type="email"` fields themselves, which could change the kept entry or show a built-in message.
- **Failures are logged without the entry or the email address.** Database errors can quote the conflicting value, so the raw error text is not logged (REQ-31). See Failure Log.
- **A dropped connection may still have saved the address.** The page cannot tell whether a connection that failed after sending reached the save. It shows the error message as REQ-29 requires; the stored record makes a retry return `DUPLICATE` (tech lead review of PRD v1.3.0, note 2).
- **No length rule for addresses.** The PRD sets none, so no address is called invalid because of its length. Two technical limits remain: the 100 KB request body, and the size PostgreSQL allows for a primary key value. In both cases the visitor sees the error message.
- **A lost reply is not a failed save.** The database can save the record and the system can still miss the answer. The system returns `FAILED`; the stored record makes a retry return `DUPLICATE`. Farooq (PM) accepted the gap with PRD rules row 6 (OI-3; see `decisions.md`).
