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
  - "Tamer's written answers to OQ-1..OQ-9, pasted by the PM on 2026-12-23"
---

# Email entry page POC

## Table of Contents

- [Context](#context): purpose, who uses it, what is out, the pass test
- [Invariants](#invariants): binding rules
- [Journeys and flows](#journeys-and-flows): submit, correct, duplicate, save failure
- [Requirements](#requirements): REQ-01 to REQ-16
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes): the order of checks and each message
- [Instrumentation](#instrumentation): how the pass test is run and read
- [Seams](#seams): the database table
- [Product specifics](#product-specifics): page wording
- [Chunky story slice map](#chunky-story-slice-map): two stories and REQ coverage
- [Open questions](#open-questions): all answered; decisions log

## Context

**Source:** a call between Farooq (Tintash) and Tamer (client), distilled in [client-call-poc-request.md](../../notes/client-call-poc-request.md), plus Tamer's written answers to the nine follow-up questions. There is no parent PRD. The PM placed this POC under the Room booking initiative for now.

**Purpose.** Prove that a visitor can enter an email address on a simple web page, submit it, and have it saved reliably. The POC proves only this basic flow. It does not test design, scale or marketing value.

**Who uses it.** Only Tintash's internal team and Tamer's invited stakeholders, through a shared link. It is not for the public or real customers. Nobody signs in.

**Out of scope.** Sign-in, a privacy notice, consent wording, confirmation emails, CAPTCHA, analytics, an admin panel or export, custom branding, checking that a mailbox exists, and sending addresses to any other system.

**Key result.**

- **OKR-1 — The pass test passes.** Ten test submissions are run: 6 valid and unique, 2 invalid, 1 empty and 1 duplicate. The POC passes only if all three hold: exactly 6 records are saved; the other 4 submissions save nothing new; every submission shows the correct message within 2 seconds. This is a pass/fail result, so it has no Passable/Good/Excellent bands.

**Operational commitments.** The page stays internal because it has no privacy or consent wording. The test data is deleted when the POC ends.

**Nouns:** *visitor* (a person using the shared link), *entry* (what the visitor typed), *email address* (an entry after its leading and trailing spaces are removed), *submission record* (one saved email address with its submission date and time), *Enter button*.

**Scope rule from the client.** Tamer's answers are the complete scope. For anything they do not cover, the team picks the simplest option without checking back. Each such choice is tagged `[ASSUMPTION: ...]` in this document.

## Invariants

- **INV-1 — Single page:** The POC shall consist of one web page.
- **INV-2 — Minimal form:** The page shall present one email input field and one button, and no other input.
- **INV-3 — One record per address:** The system shall store at most one submission record for each email address, compared without regard to upper and lower case.
- **INV-4 — Nothing leaves the system:** The system shall not send a submitted email address to any person or other system.

## Journeys and flows

### UJ-1 — Priya, a stakeholder, gets her address saved

1. Priya opens the shared link on her phone and sees the heading "Enter your email", one field showing "name@example.com", and an "Enter" button below it (REQ-01, REQ-02, REQ-03, REQ-15).
2. She types " priya@acme.com " and presses the Enter key on her keyboard (REQ-04, REQ-05).
3. The page removes the spaces and checks the format (REQ-06, REQ-08). The address is new, so one record with "priya@acme.com" and the submission date and time is saved (REQ-10).
4. Within 2 seconds, still on the same page, the field clears and she sees "Thank you. Your email has been submitted." (REQ-11, REQ-14).

### UJ-2 — Omar fixes a mistyped address

1. Omar presses "Enter" with the field empty and sees "Please enter your email address." Nothing is saved (REQ-07).
2. He types "omar@acme" and presses "Enter". He sees "Please enter a valid email address." His entry stays in the field so he can correct it, and nothing is saved (REQ-08).
3. He corrects it to "omar@acme.com", submits, and continues as in UJ-1, beat 3.

### UJ-3 — Priya submits again

1. Priya later submits "Priya@Acme.com".
2. The system finds the address already stored, ignoring case. The original record stays unchanged, nothing new is saved, and she sees "This email has already been submitted." (REQ-09).

### Alternate flow — the save fails

If the database cannot save a new record, the visitor's entry stays in the field and they see "Something went wrong. Please try again." (REQ-12).

```mermaid
flowchart TD
  A[Visitor submits entry] --> B[Remove leading and trailing spaces]
  B --> C{Empty?}
  C -- yes --> E1["Please enter your email address."]
  C -- no --> D{Valid single-address format?}
  D -- no --> E2["Please enter a valid email address. (entry kept)"]
  D -- yes --> F{Already stored, ignoring case?}
  F -- yes --> E3["This email has already been submitted."]
  F -- no --> G{Save succeeds?}
  G -- no --> E4["Something went wrong. Please try again. (entry kept)"]
  G -- yes --> OK["Thank you. Your email has been submitted. (field cleared)"]
```

## Requirements

- **REQ-01 — Heading:** The page shall show the heading "Enter your email".
- **REQ-02 — Email field:** The page shall show one input field with the placeholder text "name@example.com".
- **REQ-03 — Enter button:** The page shall show one button labelled "Enter" below the input field.
- **REQ-04 — Submit by button:** When the visitor presses the Enter button, the page shall submit the entry.
- **REQ-05 — Submit by keyboard:** When the visitor presses the keyboard Enter key while the input field has focus, the page shall submit the entry.
- **REQ-06 — Trim the entry:** When the system receives an entry, the system shall remove the spaces at the start and end of the entry before it checks the entry.
- **REQ-07 — Empty entry:** IF the entry is empty after spaces are removed, THEN the page shall show "Please enter your email address." and the system shall save nothing.
- **REQ-08 — Invalid format:** IF the entry is not one email address in a valid format, THEN the page shall show "Please enter a valid email address.", keep the entry in the field, and the system shall save nothing. An entry that holds more than one address is not in a valid format. [ASSUMPTION: "valid format" means the standard format a web browser's email field accepts; the mailbox itself is not checked.]
- **REQ-09 — Duplicate address:** IF the email address matches a stored email address without regard to upper and lower case, THEN the page shall show "This email has already been submitted.", and the system shall save nothing and keep the stored record unchanged. [ASSUMPTION: the entry stays in the field, as for the other rejected cases.]
- **REQ-10 — Save a new address:** When the system receives a valid email address that is not already stored, the system shall save one submission record that holds the email address and the submission date and time. [ASSUMPTION: the address is saved as entered after spaces are removed, without changing its case.]
- **REQ-11 — Confirm the save:** When the system saves a submission record, the page shall clear the input field and show "Thank you. Your email has been submitted." on the same page.
- **REQ-12 — Save failure:** IF the system cannot save the submission record, THEN the page shall keep the entry in the field and show "Something went wrong. Please try again."
- **REQ-13 — Same page:** The page shall show every result message on the same page, without going to another page.
- **REQ-14 (OKR-1) — Response time:** When the visitor submits an entry, the page shall show the result message within 2 seconds.
- **REQ-15 — Browsers:** The page shall work in current desktop and mobile web browsers.
- **REQ-16 — No sign-in:** The page shall accept submissions from anyone who has the link, without sign-in.

## Rules, edge cases and failure modes

The system checks an entry in this order and stops at the first case that applies:

| # | Case | What the product does | Saves? | Field afterwards | REQ |
|---|---|---|---|---|---|
| 1 | Entry has spaces at the start or end | Removes them, then continues | — | — | REQ-06 |
| 2 | Empty after trimming | "Please enter your email address." | No | Empty | REQ-07 |
| 3 | Not one validly formatted address (including several addresses) | "Please enter a valid email address." | No | Entry kept | REQ-08 |
| 4 | Address already stored, ignoring case | "This email has already been submitted." | No; original unchanged | Entry kept [ASSUMPTION] | REQ-09 |
| 5 | Database save fails | "Something went wrong. Please try again." | No | Entry kept | REQ-12 |
| 6 | New valid address | "Thank you. Your email has been submitted." | One record | Cleared | REQ-10, REQ-11 |

Two submissions of the same new address arriving at the same time must still produce only one record (INV-3).

## Instrumentation

No analytics (out of scope). OKR-1 is measured by running the pass test:

| What | How it is read | By whom |
|---|---|---|
| Records saved (expected: exactly 6) | Count the rows in the database table directly | Dev team |
| Nothing new saved by the 4 rejected submissions | Row count unchanged after each one; the duplicate's original record unchanged | Dev team |
| Correct message within 2 seconds for all 10 | Watch each submission's message and its time on screen (REQ-14) | Dev team, with Tamer's stakeholders |

## Seams

| Other side | What this POC needs from it | Owner | If unavailable |
|---|---|---|---|
| One database table | Stores each submission record (email address, submission date and time); the dev team reads it directly | Dev team | The visitor sees "Something went wrong. Please try again." and the entry stays in the field (REQ-12) |

## Product specifics

- **Heading:** "Enter your email"
- **Placeholder:** "name@example.com"
- **Button:** "Enter"
- **Messages:** exactly as quoted in REQ-07, REQ-08, REQ-09, REQ-11 and REQ-12.
- **Branding:** none. A plain page.

## Chunky story slice map

- **Story 1 — A visitor submits an address and it is saved.** Outcome: from the shared link, a visitor on desktop or mobile enters an address by button or Enter key, a record is saved, and they see the confirmation within 2 seconds; a save failure keeps their entry and says so. Delivers UJ-1 and the save-failure flow.
- **Story 2 — Wrong or repeated entries are rejected.** Outcome: empty, invalid, several-address and duplicate entries save nothing and show their own message, so the 10-submission pass test passes. Delivers UJ-2 and UJ-3.

**100% REQ Coverage Matrix**

| Item | Story |
|---|---|
| REQ-01, REQ-02, REQ-03 | Story 1 |
| REQ-04, REQ-05, REQ-06 | Story 1 |
| REQ-07, REQ-08 | Story 2 |
| REQ-09 | Story 2 |
| REQ-10, REQ-11, REQ-12, REQ-13 | Story 1 |
| REQ-14 (OKR-1) | Story 1 (timing), Story 2 (full pass test) |
| REQ-15, REQ-16 | Story 1 |
| INV-1, INV-2, INV-4 | Story 1 |
| INV-3 | Story 2 |

Every REQ, the OKR-1 measurement and every invariant has an owning story. Nothing is uncovered.

## Open questions

No open questions remain. Tamer answered all nine in writing, and said anything not covered should take the simplest option. Answers and where they landed:

| Question | Answer (summary) | Lands in |
|---|---|---|
| OQ-1 Purpose | Prove entry, submit and reliable save; nothing more | Context |
| OQ-2 Visitor | Internal team and invited stakeholders by shared link; no login; current desktop and mobile browsers | Context, REQ-15, REQ-16 |
| OQ-3 Success | 10-submission pass test | OKR-1, REQ-14, Instrumentation |
| OQ-4 One or many | One per submission; several count as invalid | REQ-08 |
| OQ-5 Destination | One database table with address and date/time; nothing sent elsewhere; read directly | REQ-10, INV-4, Seams |
| OQ-6 After submit | Same page, field clears, thank-you message; on failure entry kept with error | REQ-11, REQ-12, REQ-13 |
| OQ-7 Validation | Format only, after trimming; empty and invalid messages | REQ-06, REQ-07, REQ-08 |
| OQ-8 Duplicates | Stored once ignoring case; original unchanged; duplicate message | INV-3, REQ-09 |
| OQ-9 Page and exclusions | Heading, placeholder, "Enter" button and key; long exclusion list; internal only; test data deleted at end | REQ-01 to REQ-05, Context |
