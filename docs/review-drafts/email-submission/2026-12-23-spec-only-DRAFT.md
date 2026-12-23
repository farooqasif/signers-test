---
bc: email-submission
mode: spec-only
date: 2026-12-23
reviewer: <pending Tech lead approval>
blocking_findings: 0
outcome: PASS
status: DRAFT - not approved, not gate evidence
---

# DRAFT: bc-review email-submission (spec-only)

> **Not signed.** This is the report of an independent, read-only spec-only review run
> on 2026-12-23 from the PM's pipeline session (a separate reviewer subagent that had not
> seen the build). It is saved here for Badar (Tech lead) to read and approve. It is **not**
> in `docs/verification/bc-reviews/`, no gate row was written and the lifecycle did not move.
>
> **To approve:** in a `/pipeline` session, after `team.mjs check --role tech-lead` passes,
> copy this report (without this note and with `reviewer` set to Badar (Tech lead)) to
> `docs/verification/bc-reviews/email-submission/2026-12-23-spec-only.md`, then follow
> bc-review's "Persisted Report and Gate Evidence" section:
> 1. Add a `GATE-SREV-REPORT` row (H, PASS, signed by Badar (Tech lead)).
> 2. Add a `GATE-PROJ-SYNC` row.
> 3. Move `REFINED -> SPEC_REVIEWED`.
> 4. Run `npm run project:sync`, then `npm run project:check`.
>
> Then delete this draft. If the spec has changed since 2026-12-23, run the review again instead.
>
> **Since the review:** ES-11 has been settled. Farooq Asif (PM) accepted the gap between
> PRD rules row 10 and EMAIL-SUBMIT-019 on 2026-12-23 (recorded in `decisions.md`).

**Outcome: PASS. blocking_findings: 0.** There are 12 findings: 0 Critical, 0 High, 5 Medium and 7 Low.

## Scope and context

- **Business intent:** taken from the approved PRD v1.3.0 (`_bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md:39-43`): one page where an email address is entered, checked and saved once per address, ignoring case.
- **Scope lock:** only the email-submission bounded context. That covers the page, the trimming and format checks, the one-record-per-address rule, the submission record, the results and messages, the 2-second limit and the no-logging rule.
  - There are no adjacent bounded contexts (`docs/context-map.md:9-11`).
  - Out of scope (`docs/domain-map.md:70`): room booking, visitor identity, mailbox checks, sending emails, and the PM declaring the POC ended.
- **Code-blind:** Phase 1 inspected no `src/**`, migrations or tests.
- **Changes since approval:** between commit 94656b2 and HEAD the spec files changed only by losing their "Draft" banners. This matches the `GATE-REF-APPROVAL` evidence at `status.md:47`.
- **Scenario IDs:** all 29 IDs (EMAIL-SUBMIT-001 to 019, EMAIL-REJECT-001 to 010) are unique across `.github/skills`. Every rule BR-01 to BR-23 cites at least one scenario. No retired IDs remain. There is no `properties.md`, which is not a finding.

## Email Submission specification review

| ID | Severity | Lens | Finding | Documentation evidence | Consequence | Decision / open question |
|---|---|---|---|---|---|---|
| ES-01 | Medium | Observability and audit (redaction) | The no-logging rule (REQ-31) covers the page, the system and the database, but the spec gives a mechanism for only one database path: the duplicate-key error. It does not cover: (a) PostgreSQL writing the text of any failing statement to its log, which includes the "too-long address" failure the spec itself expects; (b) the database library logging its queries, which is on by default; (c) the page falling back to a normal form submission, which puts the entry in the URL. The EMAIL-SUBMIT-018 examples never include a failing statement. | `SKILL.md:121`; `domain-model.md:60,105,110,112`; `decisions.md:44-50`; `bdd-scenarios.md:158-170` | A submitted address can reach the database or access logs on paths the spec never addresses, breaking INV-4/REQ-31 | Require values to be passed as query parameters, never written into the SQL text. Require the library's query logging to be off. State the database log settings assumed. Forbid a normal form submission. Consider adding an EMAIL-SUBMIT-018 example with a failing save. |
| ES-02 | Medium | Missing failure paths / contradictions | BR-13 and EMAIL-SUBMIT-008 say "no record is saved" when the save fails. But the system can lose the database's answer after the insert has committed, or a server timeout can fire after the commit. Either way the system returns FAILED while the record exists. The spec accepts this unknown outcome for the page connection (EMAIL-SUBMIT-019) but not between the system and the database. | `SKILL.md:117`; `bdd-scenarios.md:78-85`; `domain-model.md:53,111` | The "no record is saved" claim cannot be guaranteed, and tests could protect a claim that is false at runtime | Reword BR-13 to say no record is saved *by a failed save*, and that a retry after an unknown outcome gets DUPLICATE (as BR-18 does). Alternatively, confirm that only failures where the database itself refused the save are in scope. |
| ES-03 | Medium | External failures (timeout) | No server-side time limit is defined for the lookup or the save. "Cannot be used" is undefined: it could mean refused, timed out, or no free database connection. A hung database leaves requests running after the page has shown its 2-second error, and they can use up all database connections. | `domain-model.md:53,108`; `SKILL.md:75-76` | Behaviour under database slowness is left to chance. Late saves are expected (EMAIL-SUBMIT-012), but hangs that never end are not covered. | Decide the server-side query and connection limits, and that hitting them is treated as FAILED |
| ES-04 | Medium | Missing failure paths / boundaries | The HTTP contract defines only `{ "entry": string }`. It does not say what happens for a missing `entry`, a non-string value (null or a number), a body that is not JSON, or a body too large for the server's body parser. The "no length limit" decision ignores the parser's size limit. | `domain-model.md:59-61,112`; `decisions.md:68-74` | Implementations can differ (a 400, a 500, or treating the value as empty), and error handling for these cases may log the request body | Specify the response (for example, a non-200 that the page shows as FAILED, with nothing logged) and the accepted body size |
| ES-05 | Medium | Ambiguity | "Other blank characters" does not name a character set; for example, it is unclear whether zero-width characters such as U+200B and U+FEFF count. "Ignoring upper and lower case" does not say how non-ASCII letters are matched (simple lower-casing or full case folding, and Unicode normalisation), and the format rule accepts non-ASCII addresses. | `domain-model.md:34,46`; `SKILL.md:112,125` | Trimming, the format rule and the duplicate check can differ between implementations, and two addresses that look identical could be saved twice | Name the whitespace set (for example, Unicode White_Space) and the comparison key (for example, Unicode lower-casing, with or without normalisation) |
| ES-06 | Low | Ambiguity | "Locks the field" does not say how. A disabled input loses focus, so after a rejection the keyboard Enter key does nothing until the visitor clicks the field again. A read-only input keeps focus. | `SKILL.md:72,124`; `domain-model.md:82`; `bdd-scenarios.md:41-47,264-269` | The correct-and-resubmit flow by keyboard behaves differently depending on the choice | Decide how the field is locked and where focus goes when it is unlocked |
| ES-07 | Low | Boundary conditions | The 2-second error fires at exactly 2 seconds and then takes time to show, so it is never strictly "within 2 seconds of the press" (BR-16, REQ-14). | `SKILL.md:120`; `domain-model.md:84`; `bdd-scenarios.md:91,319` | The pass-test timing for a slow answer is ambiguous | Confirm that the timeout error counts as on time, or set the timer slightly under 2 s |
| ES-08 | Low | Authorization and tenant isolation | Not signing in is intended (BR-04), and there are no tenants. However, the DUPLICATE message lets anyone with the link check whether an address was submitted. There is also no rate limit, no position on requests from other websites, and HTTPS is not stated for an endpoint that stores personal data. None of this is recorded as an accepted risk. | `SKILL.md:108`; `domain-model.md:58-59,90`; `docs/domain-map.md:30-41` | A link that leaks allows probing and flooding the table | Record an accepted-risk decision, or require HTTPS and a minimal limit |
| ES-09 | Low | Observability and audit (traceability) | EMAIL-SUBMIT-016 says "the failure is logged" but does not say what the log line contains (result, error class, time, request ID). Only a failed save has a scenario; a failed lookup does not. | `bdd-scenarios.md:139-144`; `domain-model.md:110` | Tests have no firm check for what a failure log must contain, and incidents are hard to trace | Define a failure log record that contains no address |
| ES-10 | Low | Observability and audit (retention and erasure) | Deleting test data (REQ-23) covers the table only. Backups, replicas and logs are not covered. | `SKILL.md:136`; `decisions.md:84-90` | Addresses may outlive the promised deletion | Say whether backups are in the deletion scope |
| ES-11 | Low | Contradictions | PRD rules table row 10 says nothing is saved when the page cannot reach the system. The spec says the address may have been saved (EMAIL-SUBMIT-019). The PM approved this scenario and the tech lead said no PRD change is needed, but the PRD text still disagrees. | PRD `:160`; `decisions.md:52-58,98`; `bdd-scenarios.md:172-182` | A known gap between the PRD and the spec stays open (CLAUDE.md: "if the PRD and an approved specification disagree, stop and ask") | Patch PRD row 10 to say "Possibly", or record the accepted gap in a decision. **Settled after the review:** the PM accepted the gap on 2026-12-23 (`decisions.md`). |
| ES-12 | Low | Scenario traceability | Some scenario clauses cannot be observed in Jest: database-server logs (EMAIL-SUBMIT-018), the browser's built-in validation (EMAIL-REJECT-005), and "below the field" (EMAIL-SUBMIT-001). Only REQ-15 is declared a manual check. | `bdd-scenarios.md:28,163,256`; `decisions.md:20-26` | `verify:bdd` could pass with weak test stand-ins | State what each such clause's test must check, or list them as manual checks |

## Prioritized open questions

1. Which log paths does REQ-31 cover beyond the duplicate-key error (ES-01)? Should parameterised queries, no query logging and no form fallback be required?
2. Should BR-13 be reworded to cover the unknown outcome between the system and the database (ES-02)?
3. What are the server-side time limits for the database, and how is a timeout mapped (ES-03)?
4. What does the system return for a malformed or oversized request (ES-04)?
5. What exact whitespace set and case-comparison rule apply (ES-05)?

## Contradictions

| Topic | Statement A | Statement B | Required resolution |
|---|---|---|---|
| Save failure outcome | `SKILL.md:117` and `bdd-scenarios.md:85`: no record is saved | `domain-model.md:111` and `bdd-scenarios.md:172-182`: a save can succeed without the page learning of it | Reword BR-13 (ES-02) |
| Connection failure | PRD rules row 10: "Saves? No" | `decisions.md:52-58` and EMAIL-SUBMIT-019: possibly saved | Patch the PRD or record the accepted gap (ES-11). Settled: gap accepted by the PM on 2026-12-23. |
| 2-second timing | `SKILL.md:120`: message within 2 s | `domain-model.md:84`: the error fires at 2 s | Clarify (ES-07) |

## Deferred items

None. There are no adjacent bounded contexts (`docs/context-map.md:9-11`).

## Cohesion

Passed. There is one capability (submit an address and see the result), one aggregate, one actor and no outside systems.
