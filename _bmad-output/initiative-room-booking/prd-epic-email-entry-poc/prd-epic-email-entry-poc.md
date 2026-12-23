---
title: "Email entry page POC"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: draft
created: "2026-12-23"
updated: "2026-12-23"
sources:
  - ../../notes/client-call-poc-request.md
  - ../../distill-sources/client-call-poc-request.txt
---

# Email entry page POC

## Table of Contents
- [Context](#context): problem, who, what is out, key results
- [Invariants](#invariants): binding rules
- [Journeys and flows](#journeys-and-flows): the visitor's path through the page
- [Requirements](#requirements): numbered REQ clauses
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes): validation and errors
- [Instrumentation](#instrumentation): how success is measured
- [Seams](#seams): where addresses go
- [Product specifics](#product-specifics)
- [Chunky story slice map](#chunky-story-slice-map): stories and REQ coverage
- [Open questions](#open-questions): what Tamer must answer (OQ-1 to OQ-9)

## Context
**Source:** a call between Farooq (Tintash) and Tamer (client), distilled in [client-call-poc-request.md](../../notes/client-call-poc-request.md). There is no parent PRD. The PM placed this POC under the Room booking initiative for now.

**What is asked for.** Tamer wants to develop a "simple POC": a single-page website with one input field where a user can add their email addresses, and a button below it. Tamer limited the scope with "that's it".

**Problem and who has it.** Not yet stated. See OQ-1 (purpose) and OQ-2 (who the visitor is).

**Out of scope.** Anything beyond the single page, the one input field and the button, per Tamer's "that's it". Exact exclusions are not yet confirmed (OQ-9).

**Key results.** Not yet stated. See OQ-3 (what success looks like for Tamer).

**Nouns:** *visitor* (the person who uses the page), *email address*, *submit button*.

## Invariants
- **INV-1 — Single page:** The POC shall consist of one web page.
- **INV-2 — Minimal form:** The page shall present one email input field and one button, and no other input.

## Journeys and flows
### UJ-1 — A visitor submits an email address

1. A visitor opens the page and sees one input field with a button below it (REQ-01, REQ-02).
2. The visitor types an email address (one or several: OQ-4) into the field.
3. The visitor presses the button (REQ-03).
4. What the visitor sees next, and what happens to the address, is not yet decided (OQ-5, OQ-6).

Alternate flows (an invalid or empty entry, a repeated address) wait on OQ-7 and OQ-8.

## Requirements
- **REQ-01 — Email input:** The page shall show one input field for an email address.
- **REQ-02 — Button placement:** The page shall show one button below the email input field.
- **REQ-03 — Submit action:** When the visitor presses the button, the page shall submit the entered value. [Blocked: where it is submitted and what follows is OQ-5 and OQ-6.]

No further requirements can be written until Tamer answers the open questions. Failure-path and measurement requirements will follow from OQ-3, OQ-7 and OQ-8.

## Rules, edge cases and failure modes
| Case | What the product does |
|---|---|
| Empty field when the button is pressed | Not decided (OQ-7) |
| Value that is not a valid email address | Not decided (OQ-7) |
| Several addresses in one entry | Not decided (OQ-4) |
| Same address submitted twice | Not decided (OQ-8) |
| The destination for addresses is unavailable | Not decided (OQ-5) |

## Instrumentation
None defined yet. Waiting on what Tamer counts as success (OQ-3).

## Seams
| Other side | What this POC needs or offers | Owner | If unavailable |
|---|---|---|---|
| Destination for submitted addresses (storage, email to Tamer, another system) | Receives the submitted addresses | Not decided (OQ-5) | Not decided (OQ-5) |

## Product specifics
Branding, wording on the page and the button label are not stated. "Enter button" may mean a button labelled "Enter" or just a submit button (OQ-9).

## Chunky story slice map
Draft, pending the open questions:

- **Story 1 — Visitor submits an email address.** Outcome: a visitor can enter an address on the page and submit it. Delivers UJ-1, beats 1–4.

**100% REQ Coverage Matrix**

| Item | Story |
|---|---|
| REQ-01 | Story 1 |
| REQ-02 | Story 1 |
| REQ-03 | Story 1 |
| INV-1 | Story 1 |
| INV-2 | Story 1 |

All current items are covered. Re-check once the open questions add requirements.

## Open questions
All owned by **Tamer** (client), to be asked by Farooq. Each one must be answered before this PRD is approved.

- **OQ-1 — Purpose:** What is the POC meant to prove or learn? Blocks: Context, key results.
- **OQ-2 — Visitor:** Who enters their email: the public, a waitlist, staff, someone else? Blocks: UJ-1, Context.
- **OQ-3 — Success:** What result would make Tamer call the POC a success, and how would it be measured? Blocks: key results, Instrumentation.
- **OQ-4 — One or many addresses:** Does a visitor enter one address per submission, or several at once? If several, how are they separated? Blocks: REQ-01, UJ-1 beat 2.
- **OQ-5 — Where addresses go:** After the button is pressed, are the addresses stored, emailed to Tamer, or sent to another system? Who owns that destination? Blocks: REQ-03, Seams.
- **OQ-6 — After submitting:** What does the visitor see after pressing the button (a confirmation message, a cleared field, a different page)? Blocks: REQ-03, UJ-1 beat 4.
- **OQ-7 — Validation:** Should the page check that the entry is a valid email address, and what happens on an empty or invalid entry? Blocks: Rules, failure-path REQs.
- **OQ-8 — Duplicates:** What happens when the same address is submitted again? Blocks: Rules.
- **OQ-9 — Page details and exclusions:** What text, title or branding goes on the page; what is the button labelled; and is anything (for example sign-in, a privacy notice or consent wording) explicitly out? Blocks: Product specifics, Context.
