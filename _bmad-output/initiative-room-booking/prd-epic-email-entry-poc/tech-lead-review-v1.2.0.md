---
title: "Tech lead review: Email entry page POC PRD"
reviewed: prd-epic-email-entry-poc.md
reviewed_version: 1.2.0
reviewer: "Badar (tech lead)"
date: "2026-12-23"
outcome: changes requested
---

# Tech lead review: Email entry page POC PRD v1.2.0

Outcome: make a small revision before the client approves the PRD. This review is not a PRD or client approval.
Claude drafted the findings; Badar agreed to them on 2026-12-23.

## Fix before approval

1. **Client answers are missing from the repo.** Most requirements rest on Tamer's written answers to OQ-1 to OQ-9, but the PRD only lists them as "pasted by the PM". Save the text in `_bmad-output/distill-sources/` and link it from the PRD's `sources`.
2. **Slow or lost connections are not covered (REQ-12, REQ-14).** Nothing says what the visitor sees when the system hangs or cannot be reached. Suggested rule: if no result arrives within 2 seconds, keep the entry and show "Something went wrong. Please try again." If the save did go through, a retry then shows "This email has already been submitted."
3. **Simultaneous duplicates have no message (REQ-21).** One record is saved, but the other visitor's message is not stated. Suggested: "This email has already been submitted."

## Smaller fixes

4. **Pass test (REQ-22)** only requires 6 records. Also require the correct message within 2 seconds for all 10 submissions, as OKR-1 does.
5. **Browsers (REQ-15)** covers REQ-01 to REQ-14 and misses REQ-20 (no browser validation messages), which depends on the browser.
6. **Deleting test data (REQ-23)** happens "when the POC ends", but no date or person decides that. The addresses may belong to real people.
