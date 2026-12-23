# Domain Map

**Project:** Email entry page POC
**Description:** Prove that a visitor can enter an email address on a simple web page, submit it, and have it saved reliably.

## Purpose

This document records confirmed business domains, subdomains, bounded contexts,
and ownership boundaries. Update it only when domain boundaries or
classifications change.

Lifecycle progress is intentionally stored in each BC's local `status.md` to
avoid merge conflicts between teams working on different BCs.

## Problem and Business Outcome

**Problem:** The client needs proof that a visitor can enter an email address on one web page, submit it, and have it saved reliably.

**Desired outcome:** The 10-submission pass test passes: exactly 6 records are saved, the other 4 submissions save nothing new, and every submission shows the correct message within 2 seconds.

## Scope

### In scope

- One web page with one email field and one "Enter" button
- Trimming and format checking of the entry
- Saving one submission record per email address, ignoring upper and lower case
- Showing the visitor the result of each submission on the same page

### Out of scope

- Sign-in
- Privacy notice and consent wording
- Confirmation emails
- CAPTCHA
- Analytics
- Admin panel or export
- Custom branding
- Checking that a mailbox exists
- Sending addresses to any other system
- Room booking behaviour: the POC sits under the Room booking initiative for administrative reasons only

## Ubiquitous Language

| Term | Confirmed meaning | Used by | Anti-terms or conflicting meanings |
|---|---|---|---|
| Visitor | A person using the shared link | Email Submission | None found |
| Page | What the visitor sees and uses (fields, button, messages) | Email Submission | Not a separate bounded context |
| System | What checks and stores entries behind the page | Email Submission | Not a separate bounded context |
| Entry | What the visitor typed | Email Submission | Not yet an email address |
| Email address | An entry after its leading and trailing whitespace is removed | Email Submission | None found |
| Submission record | One saved email address with its submission date and time | Email Submission | None found |
| Enter button | The button labelled "Enter" | Email Submission | Not the keyboard Enter key |

## Domain Inventory

Domain IDs are stable, repository-unique kebab-case identifiers.

| Domain ID | Domain/Subdomain | Classification | Business purpose | Owner | Status |
|---|---|---|---|---|---|
| `email-collection` | Email Collection | Generic | Collect and reliably save email addresses entered by visitors | Not named | Confirmed |

## Bounded Context Inventory

BC IDs are stable, repository-unique kebab-case identifiers. Never derive a new
ID merely because a display name changes.

| BC ID | Bounded context | Domain/Subdomain | Classification | Boundary role | Owns | Does not own | Local status | Source artifacts |
|---|---|---|---|---|---|---|---|---|
| `email-submission` | Email Submission | Email Collection | GENERIC | PRIMARY | Trimming of the entry; Format rule; One record per address ignoring case; Submission record; Result of each submission; Page messages; 2-second limit | Room booking; Visitor identity; Mailbox checks; Sending emails; Declaring the POC ended (PM) | `.github/skills/email-submission/status.md` | `.github/skills/email-submission/SKILL.md`; `.github/skills/email-submission/domain-model.md` (drafts, not approved) |

## Business Capabilities

| Capability | Owning BC | Trigger | Outcome | Status |
|---|---|---|---|---|
| Accept and check an entry | Email Submission | The visitor presses the Enter button or the keyboard Enter key | The entry is accepted as a valid email address or rejected | Confirmed |
| Record a new address once | Email Submission | A valid email address that is not already stored | One submission record holds the address and its submission date and time (UTC) | Confirmed |
| Tell the visitor the result | Email Submission | A submission has a result, or none arrives within 2 seconds | The correct message is shown on the same page | Confirmed |

## Boundary Decisions

Confirmed by Badar (Tech lead) on 2026-12-23.

| Decision | Status | Owner | Evidence or local decision record |
|---|---|---|---|
| One bounded context. Page and system are technical layers sharing one language and one set of rules | Confirmed | Badar (Tech lead) | `.github/skills/email-submission/status.md` Gate Evidence |
| Email Collection is the domain, classified Generic: collecting an email address is a widely solved problem and the PRD claims no strategic value | Confirmed | Badar (Tech lead) | `.github/skills/email-submission/status.md` Gate Evidence |
| The database table is this context's own storage, not another context | Confirmed | Badar (Tech lead) | `.github/skills/email-submission/status.md` Gate Evidence |
| Deleting the test data (REQ-23) is an operational task for the dev team, not a product capability | Confirmed | Badar (Tech lead) | `.github/skills/email-submission/status.md` Gate Evidence |

## Open Boundary Gaps

Gap IDs (`G<n>`) are shared with the exploration Gap Register and with the
`ID` column of each affected BC's `status.md` Open Items. Resolving a gap
updates its disposition in every table that lists it; differing dispositions
are reported as `HGW001`. Neither gap below changes the boundary. Farooq (PM)
confirms any new business rule that comes from resolving them.

| ID | Gap | Affected BCs | Owner | Disposition |
|---|---|---|---|---|
| G1 | What the page does if a result arrives after the 2-second error is showing (REQ-24) | `email-submission` | Badar (Tech lead) | Resolved 2026-12-23: a late result is ignored. Farooq (PM) confirmed it; PRD v1.3.0 REQ-27 (commit 4ea4123); spec BR-19, EMAIL-SUBMIT-011 |
| G2 | Whether "spaces" in REQ-06 and REQ-19 includes tabs and other whitespace | `email-submission` | Badar (Tech lead) | Resolved 2026-12-23: tabs and other whitespace count as spaces. Farooq (PM) confirmed it; PRD v1.3.0 REQ-06 and REQ-19 (commit 4ea4123); spec BR-21, EMAIL-SUBMIT-017, EMAIL-REJECT-004 |

## Related Artifacts

- Approved PRD: `_bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md` (v1.3.0, commit 4ea4123)
- Context map: `docs/context-map.md`
- BC specifications under `.github/skills/<bc-name>/`
- Cross-cutting ADRs under `docs/adr/`
