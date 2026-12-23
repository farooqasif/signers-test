# Email Submission Decisions

The entries after "Spec review fixes" and the change to "No length limit" were
added after the first approval described below. Badar (Tech lead) approved them
with the updated specification on 2026-12-23 (second `GATE-REF-APPROVAL` row in
`status.md`).

Concluded decisions only. Badar (Tech lead) accepted these on 2026-12-23 as part
of the refinement plan, except "A duplicate save raises no database error" and
"A dropped connection may still have saved the address", which come from Badar's
review of PRD v1.3.0. Badar approved the finished specification, including this
file, on 2026-12-23 (`GATE-REF-APPROVAL` in `status.md`).
The business rules that were Open Items G1, G2, OI-1 and OI-2 were confirmed
by Farooq (PM) on 2026-12-23 and are in the approved PRD v1.3.0 (REQ-06,
REQ-19, REQ-27 to REQ-31); `status.md` records how each was resolved.

## Technology stack

**Asked:** Which stack does the POC use? The repository had only TypeScript and Jest.

**Findings:** The PRD needs one page and one table. The hGATE templates assume NestJS and Sequelize.

**Decision/Action:** NestJS serves one plain page. PostgreSQL is used through Sequelize, with a single table in the `public` schema and no tenants.

## Browser support is a manual check

**Asked:** How is REQ-15 checked, when every scenario needs a Jest test?

**Findings:** Jest cannot show that the page works in Safari on iOS or Chrome on Android. Automated browser tests would add tooling and still need real devices for mobile.

**Decision/Action:** The team checks the six listed browsers by hand before QA sign-off. REQ-15 is recorded in `SKILL.md` as a quality requirement with no scenario.

## No property specification in this refinement

**Asked:** Should this refinement specify optional Goal 3 properties?

**Findings:** The rules are few and the scenarios cover their boundaries. The question returns at implementation.

**Decision/Action:** No `properties.md` for this refinement. `bc-implementation` asks again.

## The database enforces one record per address

**Asked:** How is a second record prevented when two submissions arrive together?

**Findings:** A check followed by a save leaves a gap between the two steps.

**Decision/Action:** The lower-cased address is the table's primary key. A conflict becomes the duplicate result.

## A duplicate save raises no database error

**Asked:** How does the save keep a duplicate address out of the database's own logs (REQ-31)?

**Findings:** Badar (Tech lead) noted in his review of PRD v1.3.0 that PostgreSQL logs a unique-key violation together with the conflicting key, which is the address in lower case. No PRD change is needed.

**Decision/Action:** The save inserts with `ON CONFLICT (comparison_key) DO NOTHING` and reads zero inserted rows as the duplicate result. EMAIL-SUBMIT-018 covers it.

## A dropped connection may still have saved the address

**Asked:** What happens when the connection drops after the entry was sent (REQ-29, PRD rules row 10)?

**Findings:** Badar (Tech lead) noted in his review of PRD v1.3.0 that the save may already have gone through, although row 10 of the PRD rules table says nothing is saved. The page cannot tell. No PRD change is needed.

**Decision/Action:** The visitor sees the error message at once and keeps the entry. A retry finds the stored record and shows the duplicate message. EMAIL-SUBMIT-019 covers it.

## Only the system checks entries

**Asked:** Should the page also check the entry before sending it?

**Findings:** Checking in both places duplicates the rules, and the PRD gives the checks to the system.

**Decision/Action:** The page sends every entry and shows the result. It applies no format rule itself.

## No length limit

**Asked:** Is there a maximum length for an email address?

**Findings:** The PRD sets none, and a limit would be a new business rule.

**Decision/Action:** No limit is specified. If the table refuses an address, the visitor sees the error message (REQ-12). The spec review added a technical limit of 100 KB on the whole request. It is not a rule about addresses: a larger request gets the error message, not the invalid message.

## No domain events and no external integrations

**Asked:** Does this context publish events or need an ACL?

**Findings:** It is the only bounded context, and its table is its own storage (confirmed in `docs/domain-map.md`).

**Decision/Action:** No events and no ACL files.

## Deleting test data has no scenario

**Asked:** Is REQ-23 a product capability?

**Findings:** The confirmed domain map treats it as an operational task for the dev team.

**Decision/Action:** It is listed in `SKILL.md` as an operational requirement, with no scenario and no code.

## PM approval of the business rules

**Asked:** Does the PM approve the business rules in the refined specification?

**Findings:** `SKILL.md` at commit 4487185 lists BR-01 to BR-23, each traced to PRD v1.3.0. EMAIL-SUBMIT-018 and EMAIL-SUBMIT-019 were added for BR-17 and BR-18.

**Decision/Action:** Farooq Asif (PM) approved BR-01 to BR-23 and scenarios EMAIL-SUBMIT-018 and EMAIL-SUBMIT-019 on 2026-12-23, in the main pipeline session ("yes, I approve"; `team.mjs check --role pm` passed as farooqasif). This is not `GATE-REF-APPROVAL`, which Badar (Tech lead) signs separately in `status.md`.

## PM accepts the gap between PRD rules row 10 and EMAIL-SUBMIT-019

**Asked:** The spec-only review (finding ES-11, 2026-12-23) found that PRD v1.3.0 rules table row 10 says nothing is saved when the page cannot reach the system, while EMAIL-SUBMIT-019 says the address may already have been saved. Patch the PRD, or accept the gap?

**Findings:** The difference is already recorded in "A dropped connection may still have saved the address" above. The page cannot tell whether a save went through after the connection dropped. Row 10 describes what the visitor sees, and a retry gets the duplicate message (BR-18).

**Decision/Action:** Farooq Asif (PM) accepted the gap on 2026-12-23 in the main pipeline session ("I accept the gap"; `team.mjs check --role pm` passed as farooqasif). The PRD stays at v1.3.0, and EMAIL-SUBMIT-019 is the behaviour to build. No scenario or rule changes.

**Spec review fixes.** The entries below come from `docs/verification/bc-reviews/email-submission/2026-12-23-spec-only.md`
(finding IDs `ES-nn`). Farooq (PM) answered OI-3 to OI-6 on 2026-12-23; his
answers are the last four entries below.

## How addresses stay out of every log

**Asked:** Which settings and design keep addresses out of the application and database logs on every failure (ES-01)?

**Findings:** Checked on 2026-12-23.

- PostgreSQL logs the text of a failing statement by default, also when it times out ([logging](https://www.postgresql.org/docs/current/runtime-config-logging.html), [`statement_timeout`](https://www.postgresql.org/docs/current/runtime-config-client.html)).
- Sequelize logs every query to the console by default ([getting started](https://sequelize.org/docs/v6/getting-started/)).
- `bind` values are sent outside the SQL text and `replacements` are not ([raw queries](https://sequelize.org/docs/v6/core-concepts/raw-queries/)).
- In Sequelize 6.37.8, a `where` value and a `bulkCreate` value appeared in the generated SQL text.
- A field without a `name` is left out of a native form submission ([HTML standard](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html)).

**Decision/Action:** Raw queries with `bind` for both statements, `logging: false`, the PostgreSQL settings in `domain-model.md`, no error objects in logs, and no `name` on the field. EMAIL-SUBMIT-020 and EMAIL-SUBMIT-022 cover it. EMAIL-SUBMIT-018 and EMAIL-SUBMIT-020 run against a real PostgreSQL.

## The system waits at most 2 seconds for the database

**Asked:** What limit applies to the database on the system side (ES-03)?

**Findings:** By default there is no limit on connecting or on a statement ([node-postgres](https://node-postgres.com/apis/client)). Limits per step alone could add up to more than 2 seconds. A cancelled statement may already have finished.

**Decision/Action:** One total limit of 2 seconds, enforced by the service, with 2-second settings on each step to stop leftover work. Reaching it gives `FAILED`, with no claim that nothing was saved. EMAIL-SUBMIT-023 covers it.

## Malformed and oversized requests

**Asked:** What does the system return for a request the page would not send (ES-04)?

**Findings:** The JSON body parser refuses a body over 100 KB with 413 and invalid JSON with 400 by default, and its error object holds the body ([body-parser](https://github.com/expressjs/body-parser)).

**Decision/Action:** 413 for a body over 100 KB, 400 for anything else malformed, both with an empty response body. Nothing is saved and no request content is logged. EMAIL-REJECT-011 covers it.

## What a failure log entry holds

**Asked:** Which fields are safe and enough (ES-06)?

**Findings:** Step and error code tell a failed check from a failed save. Recording failures that only the page sees would need a new reporting request, which can fail in the same way.

**Decision/Action:** Time, step, error code and a random request ID only. Failures seen only by the page are deliberately not recorded. EMAIL-SUBMIT-016 covers it.

## Exact whitespace and case comparison

**Asked:** Which characters count as whitespace, and how is case ignored (ES-07)?

**Findings:** `trim()` and `\s` use the same set, which includes U+FEFF but not U+200B ([ECMAScript](https://tc39.es/ecma262/multipage/text-processing.html); confirmed by running Node.js 20). `toLowerCase()` does not depend on the locale.

**Decision/Action:** JavaScript's standard whitespace and `toLowerCase()`. No Unicode normalisation and no handling of zero-width or look-alike characters, so two addresses that look the same can be saved as two records.

## The field is read-only while a submission waits

**Asked:** How is the field locked (ES-08, and ES-06 in the second review)?

**Findings:** A disabled field cannot have the focus; a read-only field can ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/readonly)).

**Decision/Action:** Read-only, so the visitor can correct the entry and press the keyboard Enter key again without clicking. EMAIL-SUBMIT-024 covers it.

## HTTPS is required and there is no rate limit

**Asked:** Does the POC need HTTPS and a limit on how many requests one visitor can send (second review, ES-08)?

**Findings:** The page sends personal data. It is internal and shared by link, and the PRD excludes CAPTCHA.

**Decision/Action:** Badar (Tech lead) agreed on 2026-12-23: the page and `POST /submissions` are served only over HTTPS wherever the POC is hosted, and there is no rate limit. This is a hosting requirement with no scenario.

## The 2-second error counts as on time

**Asked:** The error for a missing result appears when 2 seconds have passed, so strictly a moment later than "within 2 seconds" (REQ-14, REQ-24; second review, ES-07). Is that acceptable?

**Findings:** REQ-24 asks for the error only after 2 seconds without a result, so it cannot appear earlier.

**Decision/Action:** Badar (Tech lead) agreed on 2026-12-23 that this error counts as on time. Farooq (PM) sees this reading of REQ-14 when approving the updated business rules.

## PM accepts the gap between PRD rules row 6 and BR-13

**Asked:** The spec review (ES-02) found that a save can succeed while the database's reply is lost, although PRD v1.3.0 rules table row 6 says "No" under Saves when the save fails (OI-3). Reword BR-13, and patch the PRD or accept the gap?

**Findings:** The system cannot tell a lost reply from a refused save. Row 6 describes what the visitor sees, and a retry gets the duplicate message, as for row 10 above.

**Decision/Action:** Farooq Asif (PM) accepted the proposed BR-13 wording and the gap with row 6 on 2026-12-23, in the main pipeline session (`team.mjs check --role pm` passed as farooqasif). The PRD stays at v1.3.0. EMAIL-SUBMIT-025 covers it.

## Deleting test data stays as REQ-23 says

**Asked:** Should the dev team take the page offline before deleting the test data at the end of the POC (ES-10, OI-4)?

**Findings:** The proposal needed a change to REQ-23.

**Decision/Action:** Farooq Asif (PM) declined it on 2026-12-23, in the main pipeline session (`team.mjs check --role pm` passed as farooqasif). REQ-23 stays as it is: the dev team deletes all submission records within 1 working day of the PM declaring the POC ended in writing to Tamer, with no step to take the page offline first. No PRD change.

## Anyone with the link can learn whether an address was submitted

**Asked:** The duplicate message and the lack of sign-in let anyone with the link find out whether an address was submitted (ES-11, OI-5). Accept it for the POC?

**Findings:** REQ-09 requires the duplicate message and REQ-16 requires no sign-in. The link is internal, and only whether an address was submitted is revealed.

**Decision/Action:** Farooq Asif (PM) accepted the risk for the POC on 2026-12-23, in the main pipeline session (`team.mjs check --role pm` passed as farooqasif). It is listed under Accepted Risks in `SKILL.md`. No PRD change.

## An entry over 100 KB gets the error message

**Asked:** An entry too large for one request gets the error message even when it is empty or invalid, which differs from REQ-07 and REQ-08 in that extreme case (ES-04, OI-6). Accept it as a technical limit?

**Findings:** The 100 KB request limit is described in "Malformed and oversized requests" above. No real email address comes near it.

**Decision/Action:** Farooq Asif (PM) accepted the 100 KB technical limit on 2026-12-23, in the main pipeline session (`team.mjs check --role pm` passed as farooqasif). No PRD change. BR-24 and EMAIL-REJECT-012 cover it.

## PM approval of the business rules changed by the spec review fixes

**Asked:** Does the PM approve the business rules changed since his approval at commit 94656b2?

**Findings:** `SKILL.md` at commit 28a8b15 rewords BR-13, BR-16, BR-17, BR-19, BR-20 and BR-21, and adds BR-24, BR-25 and BR-26. It also states HTTPS with no rate limit, and a check of the database log settings before the first real address.

**Decision/Action:** Farooq Asif (PM) approved BR-13, BR-16, BR-17, BR-19, BR-20, BR-21 and BR-24 to BR-26 as of commit 28a8b15 on 2026-12-23, in the main pipeline session ("yes"; `team.mjs check --role pm` passed as farooqasif). This is not `GATE-REF-APPROVAL`, which Badar (Tech lead) signs separately in `status.md`.

## How the second spec review's findings are handled

**Asked:** The second spec-only review (`docs/verification/bc-reviews/email-submission/2026-12-23-spec-only-2.md`) passed with eight non-blocking findings. Change the specification again, or settle them during implementation?

**Findings:** None of them changes an approved business rule or scenario.

**Decision/Action:** Badar (Tech lead) agreed on 2026-12-23 to settle them during implementation:

- **ES2-01:** an error status, an unreadable answer or an unknown result shows the error message as soon as the answer is read. Each case gets a test.
- **ES2-02:** accepted. If the page's script fails to load, nothing is sent and the visitor sees no message.
- **ES2-03:** accepted. PostgreSQL cannot store a key above roughly 2.7 KB (to be confirmed during implementation), so a longer address gets the error message.
- **ES2-04:** each submission logs at most one failure. A database outcome after the time limit is caught and discarded.
- **ES2-05:** the module layout in `SKILL.md` gains the failure log, request ID and exception filter files.
- **ES2-06:** page scenarios run automatically in one real browser. The check in the six listed browsers stays manual.
- **ES2-07:** the pass test runs on a separate test database. Badar (Tech lead) checks the PostgreSQL log settings before the first real address, and the result is recorded in this repository.
- **ES2-08:** in the entries above, "second review" and the ES-11 cited for PRD rules row 10 mean the unsigned draft review from the PM's session, kept only in Git (commit 022ce2b, `docs/review-drafts/email-submission/2026-12-23-spec-only-DRAFT.md`).

## Badar approves the build plan

**Asked:** Does the tech lead approve the implementation plan (`docs/review-drafts/email-submission/2026-12-23-implementation-plan-DRAFT.md`, commit 0efa789)?

**Findings:** `bc-implementation` wrote the plan in the PM's session, where the tech lead could not sign. It left N1 (module layout), N3 (test tools) and N5 (Goal 3) open.

**Decision/Action:** Badar (Tech lead) approved it on 2026-12-23 in the main pipeline session ("yes"; `team.mjs check --role tech-lead` passed as badarmaqsood), with these points. The draft is deleted; Git keeps it at commit 0efa789.

- Every scenario whose steps say what the page shows or what stays in the field also gets a browser test of those steps. A scenario tag sits only on tests that exercise that scenario.
- The tests that look for addresses in logs also read the browser console.
- N1 (ES2-05): the module layout in `SKILL.md` and the ports table in `domain-model.md` are updated during the build. No business rule or scenario changes.
- N3: `embedded-postgres` and Playwright are added for tests only.

## Goal 3 is declined for the first build

**Asked:** Does this implementation get optional Goal 3 business-logic verification?

**Findings:** The scenarios already cover this small set of rules.

**Decision/Action:** Badar (Tech lead) declined it on 2026-12-23, together with the build plan. The scope is the first implementation of BR-01 to BR-26. There is no `properties.md` and no property sign-off record.

## Dependency versions for Node 20.17.0

**Asked:** Which versions run on the team's Node 20.17.0?

**Findings:** Checked on 2026-12-23.

- NestJS 12 is ESM only. A CommonJS project needs Node 20.19 or later to run it, and Node 24.9 or later to test it with Jest ([migration guide](https://docs.nestjs.com/migration-guide)).
- Playwright's documentation lists Node 20 up to version 1.60 and no longer from 1.61.

**Decision/Action:** NestJS 11 and Playwright 1.60. Revisit them when Node is upgraded.

## The key-size limit is confirmed (ES2-03)

**Asked:** How long can an address be before PostgreSQL refuses it as a key?

**Findings:** Tested on PostgreSQL 18.7. An index entry holds at most 2704 bytes, and a larger one fails with the error code 54000. PostgreSQL compresses keys first, so a longer address with much repetition can still be saved.

**Decision/Action:** No change: such an address gets the error message, as accepted in ES2-03. A repository test saves a 2,690-character random address and checks that a 6,000-character one is refused.

## Scenario tags sit only on whole-scenario tests

**Asked:** Which tests carry `[BDD:<ID>]`?

**Findings:** The plan also put scenario tags on tests of single classes, which cannot show what the page does.

**Decision/Action:** 35 scenarios are tested in a real browser against the compiled application and a real PostgreSQL. EMAIL-SUBMIT-006 (fixed server clock) and EMAIL-REJECT-011 (requests the page would not send) are tested over HTTP. Tests of single classes name the business rule instead.

## How the full review's findings are handled

**Asked:** Does the tech lead approve the full review report, and how are its 11 findings handled?

**Findings:** `docs/verification/bc-reviews/email-submission/2026-12-23-full.md`: PASS, 0 blocking, 3 Medium, 8 Low.

**Decision/Action:** Badar (Tech lead) approved the report and this handling on 2026-12-24 in the main pipeline session ("YES APPROVED"; `team.mjs check --role tech-lead` passed as badarmaqsood).

- **ES3-10:** the CI gap does not block `VERIFIED`: it is a project setup gap, and the same checks pass locally. It is fixed next as a separate change (OI-7).
- **ES3-07:** Badar owns the HTTPS and PostgreSQL log checks. Farooq (PM) is asked to name who checks the six browsers. The results are recorded in this repository (OI-8, OI-9).
- **ES3-08:** how framework errors and crashes stay free of addresses is added to the specification (OI-10).
- **ES3-06:** accepted as a technical limit. An entry with U+0000 or an unpaired surrogate can be stored differently from what was typed, or wrongly count as a duplicate. No realistic address contains them.
- **ES3-09:** a test of recovery after a database restart is added later (OI-11).
- **ES3-01, ES3-03, ES3-04, ES3-05:** wording gaps, closed together with ES3-08 (OI-10).
- **ES3-02, ES3-11:** already accepted. No action now.
