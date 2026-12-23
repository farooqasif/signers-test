# Email Submission Decisions

Concluded decisions only. Badar (Tech lead) accepted these on 2026-12-23 as part
of the refinement plan. That is not approval of the finished specification.
Three were not spelled out to Badar at the time and wait for the spec review:
"Only the system checks entries", "No domain events and no external
integrations" and "Deleting test data has no scenario".
Unconfirmed business rules are in `status.md` Open Items, not here.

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
