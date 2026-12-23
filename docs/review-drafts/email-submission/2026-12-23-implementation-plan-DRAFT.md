---
bc: email-submission
kind: implementation-plan
date: 2026-12-23
status: DRAFT - not approved, not gate evidence
approver: <pending Badar (Tech lead)>
---

# DRAFT: bc-implementation plan for email-submission

> **Not approved.** This plan was written by `bc-implementation` on 2026-12-23 in the PM's
> pipeline session. It stopped at the tech-lead plan gate because
> `team.mjs check --role tech-lead` fails on that machine. No gate row, lifecycle change,
> test or production code was written. The area is still `SPEC_REVIEWED`.
>
> **To approve:** in a `/pipeline` session where `team.mjs check --role tech-lead` passes,
> tell `bc-implementation` to use this plan. Decide N1, N3 and N5 below. Then the
> `SPEC_REVIEWED -> IMPLEMENTING` gate rows (`GATE-IMPL-READY`, `GATE-PROJ-SYNC`), the
> Transition History row and the `lifecycle:` change are written, followed by
> `npm run project:sync` and `npm run project:check`. Delete this draft once the plan is
> approved. If the spec has changed since 2026-12-23, plan again instead.
>
> Jira TEST-9 and TEST-10 are already In Progress (the PM approved the move on 2026-12-23).

## Phase 0: what was read and the code state

- **Read:** the five files in `.github/skills/email-submission/` (`SKILL.md`, `domain-model.md`, `bdd-scenarios.md`, `decisions.md`, `status.md`), `CLAUDE.md`, `.github/skills/hgate-guide/references/lifecycle-gates.md`, `tools/bdd-traceability/signoff-loop.md` and its template, `docs/verification/bc-reviews/email-submission/2026-12-23-spec-only-2.md`, and the `docs/domain-map.md` row.
- **Lifecycle:** `SPEC_REVIEWED`, so the BC can be implemented.
- **Code state:** `src/` and `test/` are empty, so this is a first build. The repo has only TypeScript, Jest and ts-jest. NestJS, Sequelize, pg, supertest and Playwright are not installed.
- **PM's machine:** Node 26.15.1, no PostgreSQL (`psql`, `pg_ctl`) and no Docker.
- **Scope:** only email-submission. There are no other BCs, events or ACLs.

## Phase 1: Specification readiness

**Readiness: READY. There are no blocking gaps.**

- `npm run verify:spec -- --bc email-submission --phase implementation` passed (exit 0): evidence for `GATE-IMPL-READY`.
- `npm run project:check`: in sync (exit 0).
- `npm run verify:bdd` fails (exit 1) with 37 BDD005 errors, as expected: no scenario has a test yet.
- The judgment checks (2, 3, 7, 8, 9, 10) pass: all 26 rules (BR-01 to BR-26) name their scenarios; the page states (Ready, Waiting) and the record's lifecycle (created once, never changed) are defined; no sign-in is explicit; concurrency and retry are explicit; failure behaviour is defined, with ES2-01 settled in `decisions.md`; the language is consistent.

### Non-blocking items for the tech lead

- **N1 (ES2-05):** `decisions.md` says the module layout "gains the failure log, request ID and exception filter files", but the layout in `SKILL.md` and the ports table in `domain-model.md` were never updated, and there is no `FailureLog` port.
  - Option (a), recommended: a short documentation-only `bc-refinement` pass first, adding those files and the port, the ~2.7 KB key-size note (ES2-03) and the corrected finding references (ES2-08).
  - Option (b): build with the files below and record it as an implementation decision. A later `bc-review` would report the layout as out of date.
- **N2 (ES2-03):** the ~2.7 KB key-size limit is confirmed against a real PostgreSQL by a test.
- **N3 (tooling):** adds `embedded-postgres` (test-only; downloads PostgreSQL itself), needed because EMAIL-SUBMIT-018 and -020 must read a real database log and the PM's machine has neither PostgreSQL nor Docker. Adds Playwright Chromium, because ES2-06 requires page scenarios to run in one real browser. CI needs both.
- **N4 (ES2-07):** before real use, not in this build. The pass test runs on a separate test database. Badar checks the PostgreSQL log settings before the first real address and records the result in this repo. The six-browser manual check (REQ-15) stays before QA.
- **N5 (Goal 3):** "Do you want Goal 3 business-logic verification for this BC implementation?" If declined, the decline and reason go into `decisions.md`, and `GATE-IMPL-PROPS` is signed later.

## Phase 2: Traceability matrix

Test levels:

| Code | Level | File |
|---|---|---|
| U-EA | Domain unit | `src/email-submission/domain/email-address.spec.ts` |
| U-SR | Domain unit | `src/email-submission/domain/submission-record.spec.ts` |
| U-SVC | Application unit (fake repository, clock and failure log; Jest fake timers) | `src/email-submission/application/submit-entry.service.spec.ts` |
| U-PG | Page logic unit (fake send and timers) | `src/email-submission/presentation/page/page-controller.spec.ts` |
| I-REPO | Repository against embedded PostgreSQL | `src/email-submission/infrastructure/persistence/sequelize-submission-record.repository.spec.ts` |
| I-LOG | Real PostgreSQL with the required log settings; reads the server log and captured app output | `test/email-submission/logs.pg.spec.ts` |
| E-HTTP | supertest against the Nest app | `test/email-submission/http.e2e.spec.ts` |
| B | Playwright Chromium against the Nest app on embedded PostgreSQL | `test/email-submission/page.browser.spec.ts` |

Scenario coverage. Every test title carries `[BDD:<id>]`.

| Scenario IDs | Test levels |
|---|---|
| SUBMIT-001, SUBMIT-003, SUBMIT-022 (both examples), SUBMIT-024, REJECT-005, REJECT-006, REJECT-012 | B |
| SUBMIT-002, SUBMIT-013, SUBMIT-019 | B and U-PG |
| SUBMIT-004, REJECT-011, SUBMIT-015 | E-HTTP (SUBMIT-015 also checks the wiring: only the repository, clock and failure-log outputs exist) |
| SUBMIT-005, SUBMIT-017, REJECT-002, REJECT-003, REJECT-004 | U-EA and E-HTTP |
| REJECT-001 | U-EA, U-SVC and B |
| SUBMIT-006 | U-SR and U-SVC |
| SUBMIT-007, SUBMIT-008, SUBMIT-012, SUBMIT-016, SUBMIT-023, SUBMIT-025, REJECT-009 | U-SVC |
| REJECT-007 | U-SVC and I-REPO |
| REJECT-008 | U-SVC and I-REPO (two inserts in parallel) |
| SUBMIT-009, SUBMIT-010, SUBMIT-011, SUBMIT-014, SUBMIT-021 | U-PG and B (B uses `page.clock` and request interception) |
| SUBMIT-018, SUBMIT-020 | I-LOG. For -020: the duplicate-check and save refusals use revoked SELECT and INSERT rights; the slow save holds an uncommitted conflicting insert so `statement_timeout` stops it. |
| REJECT-010 (pass test) | B on a fresh test database |

Every rule from BR-01 to BR-26 maps to the scenarios above. Tests without a scenario ID trace to `decisions.md`:

- ES2-01: an error status, an unreadable answer and an unknown result each show the error message at once (U-PG).
- ES2-03: the key-size limit gives `FAILED` (I-REPO).
- ES2-04: each submission logs at most one failure, and a late database outcome is discarded (U-SVC).

Coverage: 37 of 37 scenarios and 26 of 26 rules.

## Phase 3: Implementation plan

Everything goes under `src/email-submission/` unless a path says otherwise. In each slice the failing test comes before the production code.

1. **Slice 1, email address rules.** Test U-EA. Then `domain/email-address.ts`: trims with `trim()`, applies the format rule using `\s`, builds the comparison key with `toLowerCase()`.
2. **Slice 2, submission record and result.** Test U-SR. Then `domain/submission-record.ts`, `domain/submission-result.ts`, `domain/ports/submission-record.repository.ts`, `domain/ports/clock.ts`, `domain/ports/failure-log.ts` (N1).
3. **Slice 3, submit an entry.** Test U-SVC. Then `application/submit-entry.use-case.ts` and `application/submit-entry.service.ts`: checks in the order empty, format, duplicate, save; one 2-second total limit from when the entry arrives; no database step starts after it; a late outcome is caught and discarded; at most one failure entry per submission; random UUID request ID; nothing from the entry or error objects is logged.
4. **Slice 4, persistence.** Test I-REPO, using `test/support/embedded-pg.ts` started from Jest global setup. Then:
   - `infrastructure/persistence/submission-record.model.ts`: public schema, no timestamps.
   - `infrastructure/persistence/migrations/create-submission-records.ts`, run by umzug from a `db:migrate` script.
   - `infrastructure/persistence/sequelize-submission-record.repository.ts`: raw `sequelize.query` with `bind`, and `INSERT ... ON CONFLICT (comparison_key) DO NOTHING`; zero inserted rows means `ALREADY_STORED`.
   - `infrastructure/persistence/sequelize.config.ts`: `logging: false`; `pool.acquire`, `connectionTimeoutMillis`, `statement_timeout` and `query_timeout` all 2000 ms.
   - `infrastructure/system-clock.ts`.
   - `infrastructure/stdout-failure-log.ts`: time, step, code and request ID only.
5. **Slice 5, HTTP and logs.** Tests E-HTTP and I-LOG. Then `presentation/submission.controller.ts` (`POST /submissions`), `presentation/json-body.middleware.ts` (100 KB limit), `presentation/request-exception.filter.ts` (413 or 400 with an empty body, and a `request` step failure entry). The Nest logger is replaced so no stack or error object is printed.
6. **Slice 6, the page.** Tests U-PG, then B. Then:
   - `presentation/page/index.html`: a form with `novalidate`; a plain text field with an email keyboard hint and no `name`; an "Enter" button below it.
   - `presentation/page/page-controller.ts`: pure state logic (Ready and Waiting, read-only lock, results tied to their own submission, the 2-second limit, immediate error on a failed connection or bad answer).
   - `presentation/page/page.ts`: connects that logic to the HTML.
   - `presentation/page.controller.ts`: serves `GET /` and the compiled script.
7. **Final wiring:** `email-submission.module.ts`, `src/app.module.ts`, `src/main.ts` (`bodyParser: false`); `tsconfig.page.json`; `package.json` scripts `build`, `build:page`, `start`, `db:migrate`, `test:unit`; Jest unit, integration and browser projects with global setup. New dependencies: @nestjs/common, @nestjs/core, @nestjs/platform-express, reflect-metadata, rxjs, sequelize ^6.37.8, pg, umzug. Dev only: supertest, @types/supertest, playwright, embedded-postgres.
8. **Validation:** `npx tsc --noEmit`, `npm test`, `npm run verify:spec -- --bc email-submission --phase implementation`, `npm run verify:bdd` (must exit 0), `npm run project:check`. Then commit a clean revision, run the sign-off loop and write the record under `docs/verification/bdd-signoffs/email-submission/`.

## Waiting on Badar (Tech lead)

1. Approve this plan, including option (a) or (b) for N1 and the new dependencies in N3.
2. Answer the Goal 3 question (N5).
3. Later: the BDD sign-off (`GATE-IMPL-SIGNOFF`) and `GATE-IMPL-PROPS`.
