---
schema_version: 1
module: email-submission
status: SIGNED_OFF
verified_revision: ab37e5c4de13d887f7ed09f8f943bd4e64bcbc97
verifier_schema_version: 1
signed_off_at: 2026-12-23T23:20:32+05:00
reviewer: Badar (Tech lead)
---

# BDD-to-TDD Sign-Off - Email Submission

## Scope

- **Owning workflow:** `bc-implementation`
- **Specification:** `.github/skills/email-submission/bdd-scenarios.md`
- **Change:** first implementation of BR-01 to BR-26
- **Verified revision:** `ab37e5c4de13d887f7ed09f8f943bd4e64bcbc97`

## Final Evidence

| Evidence | Command | Result |
|---|---|---|
| Jest | `npm test` | PASS (12 suites, 234 of 234 tests) |
| Repository BDD traceability | `npm run --silent verify:bdd -- --format json` | PASS (exit 0) |

Repository summary:

```text
1 scenario file, 12 test files, 37 scenarios, 37 covered, 37 test references, 0 errors, 0 warnings
```

## Module Scenario Evidence

A title with `%s` or `%j` is one test that runs once for each example.

| Scenario ID | Specification | Active Jest test(s) | Test result | Human assessment |
|---|---|---|---|---|
| `EMAIL-SUBMIT-001` | `.github/skills/email-submission/bdd-scenarios.md:32` | `test/email-submission/submit.browser.spec.ts:25` - shows only what is needed to submit | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-002` | `.github/skills/email-submission/bdd-scenarios.md:40` | `test/email-submission/submit.browser.spec.ts:39` - saves a new address with the Enter button | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-003` | `.github/skills/email-submission/bdd-scenarios.md:50` | `test/email-submission/submit.browser.spec.ts:55` - saves a new address with the keyboard Enter key | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-004` | `.github/skills/email-submission/bdd-scenarios.md:58` | `test/email-submission/submit.browser.spec.ts:67` - needs no sign-in | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-005` | `.github/skills/email-submission/bdd-scenarios.md:65` | `test/email-submission/submit.browser.spec.ts:82` - removes spaces around the entry | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-006` | `.github/skills/email-submission/bdd-scenarios.md:71` | `test/email-submission/http.e2e.spec.ts:139` - keeps the typed case and records the time of saving in UTC | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-007` | `.github/skills/email-submission/bdd-scenarios.md:79` | `test/email-submission/failures.browser.spec.ts:33` - shows the error and saves nothing when the check fails | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-008` | `.github/skills/email-submission/bdd-scenarios.md:87` | `test/email-submission/failures.browser.spec.ts:41` - shows the error and saves nothing when the save fails | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-009` | `.github/skills/email-submission/bdd-scenarios.md:96` | `test/email-submission/waiting.browser.spec.ts:30` - shows the error 2 seconds after the press when no result arrives | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-010` | `.github/skills/email-submission/bdd-scenarios.md:104` | `test/email-submission/waiting.browser.spec.ts:48` - shows the error at once when the page cannot connect | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-011` | `.github/skills/email-submission/bdd-scenarios.md:111` | `test/email-submission/waiting.browser.spec.ts:55` - ignores a result that arrives after the error message | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-012` | `.github/skills/email-submission/bdd-scenarios.md:119` | `test/email-submission/waiting.browser.spec.ts:73` - shows the duplicate message on a retry after a save without an answer in time | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-013` | `.github/skills/email-submission/bdd-scenarios.md:127` | `test/email-submission/waiting.browser.spec.ts:90` - ignores another press of %s while a submission is waiting | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-014` | `.github/skills/email-submission/bdd-scenarios.md:140` | `test/email-submission/waiting.browser.spec.ts:120` - removes the previous message when a new submission starts | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-015` | `.github/skills/email-submission/bdd-scenarios.md:146` | `test/email-submission/submit.browser.spec.ts:89` - sends the address nowhere else | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-016` | `.github/skills/email-submission/bdd-scenarios.md:153` | `test/email-submission/logs.browser.spec.ts:58` - logs one failure without the address when it cannot %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-017` | `.github/skills/email-submission/bdd-scenarios.md:166` | `test/email-submission/submit.browser.spec.ts:106` - removes %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-018` | `.github/skills/email-submission/bdd-scenarios.md:179` | `test/email-submission/logs.browser.spec.ts:72` - leaves no trace of %s in any log | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-019` | `.github/skills/email-submission/bdd-scenarios.md:193` | `test/email-submission/waiting.browser.spec.ts:135` - shows the error at once when the connection drops after the save | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-020` | `.github/skills/email-submission/bdd-scenarios.md:205` | `test/email-submission/logs.browser.spec.ts:97` - leaves no address in any log when the database %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-021` | `.github/skills/email-submission/bdd-scenarios.md:220` | `test/email-submission/waiting.browser.spec.ts:153` - keeps a late result away from a newer submission | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-022` | `.github/skills/email-submission/bdd-scenarios.md:232` | `test/email-submission/submit.browser.spec.ts:120` - puts no entry in a URL when the page's script %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-023` | `.github/skills/email-submission/bdd-scenarios.md:244` | `test/email-submission/failures.browser.spec.ts:50` - stops waiting for a slow %s after 2 seconds | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-024` | `.github/skills/email-submission/bdd-scenarios.md:257` | `test/email-submission/submit.browser.spec.ts:145` - lets the field be used again after "%s" | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-SUBMIT-025` | `.github/skills/email-submission/bdd-scenarios.md:272` | `test/email-submission/failures.browser.spec.ts:80` - shows the error when the database's reply to a save is lost, then the duplicate message | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-001` | `.github/skills/email-submission/bdd-scenarios.md:290` | `test/email-submission/reject.browser.spec.ts:43` - rejects the empty entry %j | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-002` | `.github/skills/email-submission/bdd-scenarios.md:302` | `test/email-submission/reject.browser.spec.ts:48` - rejects an entry with %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-003` | `.github/skills/email-submission/bdd-scenarios.md:326` | `test/email-submission/reject.browser.spec.ts:68` - accepts an entry with %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-004` | `.github/skills/email-submission/bdd-scenarios.md:340` | `test/email-submission/reject.browser.spec.ts:79` - treats other whitespace like spaces: %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-005` | `.github/skills/email-submission/bdd-scenarios.md:353` | `test/email-submission/reject.browser.spec.ts:88` - shows the page's own message for %j, not the browser's | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-006` | `.github/skills/email-submission/bdd-scenarios.md:364` | `test/email-submission/reject.browser.spec.ts:101` - saves a rejected entry after it is corrected | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-007` | `.github/skills/email-submission/bdd-scenarios.md:372` | `test/email-submission/reject.browser.spec.ts:111` - rejects %s when it is already stored | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-008` | `.github/skills/email-submission/bdd-scenarios.md:386` | `test/email-submission/reject.browser.spec.ts:124` - saves one record when two visitors submit the same new address together | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-009` | `.github/skills/email-submission/bdd-scenarios.md:394` | `test/email-submission/failures.browser.spec.ts:93` - rejects %j before looking up stored addresses | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-010` | `.github/skills/email-submission/bdd-scenarios.md:405` | `test/email-submission/reject.browser.spec.ts:139` - passes the 10-submission test | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-011` | `.github/skills/email-submission/bdd-scenarios.md:425` | `test/email-submission/http.e2e.spec.ts:42` - refuses %s | PASS | Accepted: asserts the scenario's outcome |
| `EMAIL-REJECT-012` | `.github/skills/email-submission/bdd-scenarios.md:441` | `test/email-submission/reject.browser.spec.ts:170` - shows the error for an entry larger than 100 KB | PASS | Accepted: asserts the scenario's outcome |

EMAIL-SUBMIT-006 and EMAIL-REJECT-011 run over HTTP. The other 35 run in Chromium against the compiled application and a real PostgreSQL.

## Attempt History

| Attempt | Candidate revision | Jest | Verifier | Resulting state | Human feedback |
|---:|---|---|---|---|---|
| 1 | `c8d24d1` | FAIL (1 of 234) | Not offered for sign-off, because Jest failed | `CHANGES_REQUIRED` | None |
| 2 | `ab37e5c4de13d887f7ed09f8f943bd4e64bcbc97` | PASS (234 of 234) | exit 0 | `AWAITING_SIGN_OFF` | None |

## Attempt Diagnostics and Requested Changes

### Attempt 1

One storage test released its database lock before PostgreSQL had stopped the slow save, so the save could still go through, which the specification allows. The test was corrected to wait until PostgreSQL stops the save. The application did not change.

**Human response:** none; this attempt was not presented for sign-off.

### Attempt 2

```text
BDD000 traceability valid
```

**Human response:** explicit approval.

## Final Human Decision

**Decision:** SIGNED_OFF

**Evidence:** Asked in the main pipeline session: "As tech lead, do you sign off that these tests meaningfully protect the 37 scenarios at `ab37e5c`, along with the Goal 3 decision and the two accepted points, or do you want changes first?" Reply: "sign off". `node tools/pipeline/team.mjs check --role tech-lead` passed as badarmaqsood.

**Accepted for now:**

- NestJS 11 and Playwright 1.60, because newer versions do not support Node 20.17. Upgrade Node before any real use.
- Seven moderate `npm audit` findings, through dependencies of `sequelize` and `umzug`. Check them again before hosting.

**Not covered by this evidence:** the manual check in the six listed browsers (REQ-15), HTTPS, the PostgreSQL log settings on the real server, and CI.

**Limitations acknowledged:** The verifier proves static scenario-to-test
linkage and repository-wide ID validity. Human review, supported by the recorded
Jest result, assessed whether the linked tests meaningfully assert the specified
behavior.
