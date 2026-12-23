# Email Submission Decisions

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

**Decision/Action:** No limit is specified. If the table refuses an address, the visitor sees the error message (REQ-12).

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
