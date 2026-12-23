---
name: email-submission
description: >
  Bounded context for the email entry page POC: one page where a visitor enters
  an email address, the check of that entry, and the saving of one submission
  record per address. Load it for work on the email entry page, the format rule,
  duplicate addresses, submission records, or the page messages. Trigger
  phrases: "email submission", "email entry page", "submission record",
  "duplicate email address", "the 2-second limit".
---

# Email Submission — Bounded Context

BR-01 to BR-23 trace to the approved PRD v1.3.0. BR-24 to BR-26 are technical
rules from the spec review. Approvals are recorded in `status.md` and
`decisions.md`.

## Purpose

Let a visitor enter an email address on one page, submit it, and have it saved
reliably. This context owns the checks on the entry, the submission record and
the message the visitor sees. It exists to prove this basic flow only.

Source: approved PRD v1.3.0 (commit 4ea4123; client approval recorded in
commit 8c661b0),
`_bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md`.

## Classification

Generic Subdomain. No ACL: the context has no external integration.

## NestJS Module

```text
src/email-submission/
  email-submission.module.ts               # Wires ports to adapters
  domain/
    submission-record.ts                   # SubmissionRecord aggregate
    email-address.ts                       # EmailAddress value object: trimming, format rule, equality
    submission-result.ts                   # SubmissionResult enum
    ports/
      submission-record.repository.ts      # SubmissionRecordRepository port
      clock.ts                             # Clock port
      failure-log.ts                       # FailureLog port
  application/
    submit-entry.use-case.ts               # SubmitEntry port and its interface
    submit-entry.service.ts                # Runs the checks in order and returns one result
    request-id.ts                          # Makes the random request ID for a failure entry
  infrastructure/
    persistence/
      sequelize.config.ts                  # Connection options: no query logging, 2-second limits
      submission-record.model.ts           # Sequelize model, public schema
      sequelize-submission-record.repository.ts # Implements SubmissionRecordRepository
      migrate.ts                           # Runs the migrations
      migrations/
        create-submission-records.ts       # Creates the table
    system-clock.ts                        # Implements Clock
    stdout-failure-log.ts                  # Implements FailureLog
  presentation/
    submission.controller.ts               # Receives an entry, returns the result
    json-body.middleware.ts                # Reads the JSON body, limited to 100 KB
    request-exception.filter.ts            # Answers errors with an empty body, logs refused requests
    request-refused.ts                     # The error for a refused request: its status only
    page.controller.ts                     # Serves the page
    page/
      index.html                           # Heading, field, Enter button, message area
      page-controller.ts                   # Page states, the 2-second limit, which message to show
      page.ts                              # Connects page-controller.ts to the HTML
```

## Key Aggregates

- **SubmissionRecord**: one saved email address and its submission date and time. Created once and never changed. The only removal is the operational deletion of test data after the POC ends.

## External Integrations

None. The database table is this context's own storage.

## Submission Lifecycle

1. The visitor presses the Enter button, or the keyboard Enter key in the field.
2. The page removes any earlier message, makes the field read-only, starts its 2-second limit and sends the entry to the system. Further presses do nothing until a message shows.
3. The system trims the entry, then stops at the first case that applies: empty, invalid format, duplicate check fails, already stored, save fails, saved.
4. The page shows the message for the result and unlocks the field. It clears the field only when a record was saved.
5. If no result arrives within 2 seconds, or the page cannot reach the system, the page shows the error message and keeps the entry. A connection failure shows it at once.
6. A result that arrives after the error message is showing is ignored. If the save went through anyway, a retry shows the duplicate message.
7. If the database has not finished within 2 seconds of the entry reaching the system, the system stops waiting and the result is failed (BR-25).

| Result | Message on the page | Field afterwards |
|---|---|---|
| `SAVED` | "Thank you. Your email has been submitted." | Cleared |
| `EMPTY` | "Please enter your email address." | Entry kept |
| `INVALID_FORMAT` | "Please enter a valid email address." | Entry kept |
| `DUPLICATE` | "This email has already been submitted." | Entry kept |
| `FAILED`, or no usable result | "Something went wrong. Please try again." | Entry kept |

## Concurrency & Re-request Rules

- The database allows one record per comparison key. When two submissions of the same new address arrive together, one is saved and the other gets the duplicate result.
- The save skips an existing comparison key without raising a database error, so the database never writes the conflicting address to its own log (BR-17).
- A retry after a save that went through finds the stored record, so it is safe to repeat. This covers a result that came too late and a connection that dropped after the entry was sent.
- The page has at most one submission waiting at a time (BR-20).

## Domain Events Emitted

| Event | Payload | Consumed By |
|---|---|---|
| None | - | - |

No other bounded context exists, so nothing would consume an event.

## Core Business Rules

Scenario IDs are short here: `SUBMIT-001` means `EMAIL-SUBMIT-001`.

1. **BR-01** There is one page. It shows the heading "Enter your email", one field with the placeholder "name@example.com", and one button labelled "Enter" below the field, and no other input. (PRD: REQ-01, REQ-02, REQ-03, INV-1, INV-2. Scenarios: SUBMIT-001.)
2. **BR-02** Pressing the Enter button submits the entry. (PRD: REQ-04. Scenarios: SUBMIT-002.)
3. **BR-03** Pressing the keyboard Enter key while the field has focus submits the entry. (PRD: REQ-05. Scenarios: SUBMIT-003.)
4. **BR-04** Anyone with the link can submit without signing in. (PRD: REQ-16. Scenarios: SUBMIT-004.)
5. **BR-05** Whitespace at the start and end of the entry is removed before any check. (PRD: REQ-06. Scenarios: SUBMIT-005.)
6. **BR-06** An entry that is empty after trimming is rejected as empty. (PRD: REQ-07, REQ-17. Scenarios: REJECT-001.)
7. **BR-07** An email address is valid only when it has exactly one "@", at least one character before it, a domain after it with at least one dot and no empty part, and no whitespace, commas or semicolons. A domain that starts or ends with a dot is invalid. (PRD: REQ-08, REQ-17, REQ-19. Scenarios: REJECT-002, REJECT-003.)
8. **BR-08** At most one submission record exists for each email address, ignoring upper and lower case. (PRD: INV-3, REQ-09, REQ-17. Scenarios: REJECT-007, REJECT-008.)
9. **BR-09** A duplicate never changes the stored submission record. (PRD: REQ-18. Scenarios: REJECT-007.)
10. **BR-10** When two submissions of the same new address arrive together, one is saved and the other gets the duplicate message. (PRD: REQ-21, REQ-25. Scenarios: REJECT-008.)
11. **BR-11** A new valid address is saved as typed after trimming, with the submission date and time from the server clock in UTC. (PRD: REQ-10. Scenarios: SUBMIT-002, SUBMIT-006.)
12. **BR-12** The checks run in the order empty, format, duplicate, save, and stop at the first case that applies. (PRD: PRD case table. Scenarios: REJECT-009.)
13. **BR-13** If the duplicate check fails, the save fails, or the database's reply to the save is lost, the visitor sees the error message. No record is saved when the check fails or the database refuses the save. When the reply is lost, the record may have been saved, and a retry then shows the duplicate message. (PRD: REQ-12; differs from PRD rules row 6, an accepted gap in `decisions.md`. Scenarios: SUBMIT-007, SUBMIT-008, SUBMIT-025.)
14. **BR-14** Every message appears on the same page, using the page's own text and never the browser's built-in validation. (PRD: REQ-13, REQ-20. Scenarios: SUBMIT-002, REJECT-005.)
15. **BR-15** The field is cleared only when a record is saved. In every other case the entry stays so it can be corrected and submitted again. (PRD: REQ-07, REQ-08, REQ-09, REQ-11, REQ-12. Scenarios: SUBMIT-002, SUBMIT-007, REJECT-001, REJECT-002, REJECT-006, REJECT-007.)
16. **BR-16** The message appears within 2 seconds of the press. If no result has arrived by then, the page shows the error message and keeps the entry. That error counts as on time. (PRD: REQ-14, REQ-24, REQ-26. Scenarios: SUBMIT-002, SUBMIT-009, REJECT-010.)
17. **BR-17** A submitted email address is not sent to any person or other system. No log written by the page, the system or the database holds a submitted entry or email address. The entry never appears in a URL. (PRD: INV-4, REQ-31. Scenarios: SUBMIT-015, SUBMIT-016, SUBMIT-018, SUBMIT-020, SUBMIT-022.)
18. **BR-18** A retry after a save that went through shows the duplicate message, including when the visitor saw the error message because the result came too late or the connection dropped after the entry was sent. (PRD: REQ-09, PRD rules rows 9 and 11. Scenarios: SUBMIT-012, SUBMIT-019.)
19. **BR-19** A result that arrives after the error message is showing for that submission is ignored, and the error message stays. It is also ignored while a newer submission is waiting: only the newer submission's own result counts. (PRD: REQ-27. Scenarios: SUBMIT-011, SUBMIT-021.)
20. **BR-20** While a submission is waiting, the field is locked and further presses of the Enter button or the keyboard Enter key do nothing. Both work again when any message shows, including the error message. Locking does not take the focus away from the field. (PRD: REQ-28. Scenarios: SUBMIT-013, SUBMIT-024.)
21. **BR-21** In BR-05, BR-06 and BR-07, whitespace means spaces, tabs and other blank characters, not only the space character. The exact set is JavaScript's standard whitespace, listed in `domain-model.md`. (PRD: REQ-06, REQ-19. Scenarios: SUBMIT-017, REJECT-003, REJECT-004.)
22. **BR-22** When the page cannot reach the system, it shows the error message at once, without waiting the 2 seconds, and keeps the entry. (PRD: REQ-29. Scenarios: SUBMIT-010, SUBMIT-019.)
23. **BR-23** The message from the previous submission disappears when a new submission starts. (PRD: REQ-30. Scenarios: SUBMIT-014.)
24. **BR-24** A request that is not valid JSON, has no text entry, or is larger than 100 KB gets an error status, and nothing is saved. A visitor whose entry is too large for one request sees the error message, even if the entry is empty or invalid; Farooq (PM) accepted this technical limit (OI-6). (PRD: not in PRD; technical, supports REQ-12 and REQ-31. Scenarios: REJECT-011, REJECT-012.)
25. **BR-25** The system waits at most 2 seconds for the database, counted from the moment it receives the entry. After that the result is failed and no further database step starts. A save already running at that moment may still go through. (PRD: not in PRD; technical, supports REQ-12. Scenarios: SUBMIT-023.)
26. **BR-26** Each failure the system sees is logged with only the time, the step, an error code and a random request ID. Failures that only the page sees are not recorded. (PRD: not in PRD; technical, supports REQ-31. Scenarios: SUBMIT-016, SUBMIT-023, REJECT-011.)

The pass test (OKR-1, REQ-22, REQ-26) is `EMAIL-REJECT-010`.

## Quality and Operational Requirements

These have no scenario, by decision (see `decisions.md`).

- **Browsers (REQ-15):** before QA sign-off, the team checks REQ-01 to REQ-14, REQ-20, REQ-24 and REQ-27 to REQ-30 by hand in the latest stable Chrome, Safari, Firefox and Edge on desktop, Safari on iOS, and Chrome on Android.
- **Deleting test data (REQ-23):** the dev team deletes all submission records within 1 working day of the PM declaring the POC ended in writing to Tamer. This is an operational task, not a product capability.
- **HTTPS:** wherever the POC is hosted, the page and `POST /submissions` are served only over HTTPS. There is no rate limit.
- **Logs (REQ-31):** before the first real address is submitted, whoever runs the database checks the PostgreSQL settings listed in `domain-model.md`, Keeping Addresses Out of Logs.

## Accepted Risks

- Anyone with the link can find out whether an address was submitted, because the page says "This email has already been submitted." and there is no sign-in. This is accepted for the POC: the link is internal, and only whether an address was submitted is revealed. This follows REQ-09 and REQ-16. Farooq (PM) accepted it on 2026-12-23 (OI-5).

## VO Discipline

A Value Object earns a dedicated class only when it carries at least one of:
validation invariants, non-trivial equality semantics, or behaviour. Plain
string and number wrappers are `type` aliases colocated with the aggregate.

- **VO class:** `EmailAddress` (format rule, and equality that ignores case)
- **Type alias:** `ComparisonKey`

## Ubiquitous Language

| Term | Meaning | NOT: (anti-terms) |
|---|---|---|
| Visitor | A person using the shared link | user, customer, guest |
| Page | What the visitor sees and uses: field, button and messages | screen, website |
| System | What checks and stores entries behind the page | backend, API |
| Entry | What the visitor typed | input value |
| Email address | An entry after its leading and trailing whitespace is removed | mailbox |
| Submission record | One saved email address with its submission date and time | row, lead |
| Enter button | The button labelled "Enter". Different from the keyboard Enter key | submit button |
| Result | The outcome of one submission: saved, empty, invalid format, duplicate or failed | response code |

## Related Context Files

- `domain-model.md`: aggregate, value object, ports, table and design decisions
- `bdd-scenarios.md`: Gherkin scenarios with stable IDs
- `decisions.md`: concluded decisions for this context
- `status.md`: lifecycle, gate evidence and open items
