---
tracker_id: "TEST-8"
remote: "https://tintash.atlassian.net/browse/TEST-8"
type: epic
title: "Email Submission"
parent: "initiative-room-booking"
covers: ["email-submission"]
after: []
refined: true
hitl: false
risk: low
---

# Email Submission

## Description

One epic for the `email-submission` bounded context. Its stories are copies of the
approved scenarios in `.github/skills/email-submission/bdd-scenarios.md`, one story per
Feature. The specification, not this ticket, is the source of behaviour.

## Boundaries

- In: the one submission page, trimming, the format rule, one record per address ignoring case, the submission record, page messages and the 2-second limit.
- Out: room booking, visitor identity, mailbox checks, sending emails, and declaring the POC ended (PM).
- Operational, no story: deleting test data within 1 working day of the POC ending (REQ-23), and the manual browser check before QA sign-off (REQ-15).

## References

- spec - .github/skills/email-submission/SKILL.md
- spec - .github/skills/email-submission/bdd-scenarios.md
- prd - _bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md (v1.3.0)

## Notes

- Decision: 2026-12-23 one epic for the bounded context and one story per Feature, copied from the approved scenarios (Tintash pipeline rule).
- Decision: 2026-12-23 tracker is Jira (TEST)
