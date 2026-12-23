---
title: "Email entry page POC"
template: prd-epic
label: "Epic PRD"
version: 1.3.0
status: final
approved: "v1.3.0 (commit 4ea4123), approved by Tamer (Merit) on 2026-12-23"
created: "2026-12-23"
updated: "2026-12-23"
sources:
  - ../../notes/client-call-poc-request.md
  - ../../distill-sources/client-call-poc-request.txt
  - ../../distill-sources/tamer-answers-oq1-oq9.md
  - tech-lead-review-v1.2.0.md
  - tech-lead-review-v1.3.0.md
---

# Email entry page POC

## Table of Contents

- [Context](#context): purpose, who uses it, what is out, the pass test
- [Invariants](#invariants): binding rules
- [Journeys and flows](#journeys-and-flows): submit, correct, duplicate, failure
- [Requirements](#requirements): REQ-01 to REQ-31
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes): the order of checks and each message
- [Instrumentation](#instrumentation): how the pass test is run and read
- [Seams](#seams): the database table
- [Product specifics](#product-specifics): messages and branding
- [Chunky story slice map](#chunky-story-slice-map): two stories and REQ coverage
- [Open questions](#open-questions): all answered; decisions log; v1.3.0 changes

## Context

**Source:** a call between Farooq (Tintash) and Tamer (client), distilled in [client-call-poc-request.md](../../notes/client-call-poc-request.md), plus [Tamer's written answers](../../distill-sources/tamer-answers-oq1-oq9.md) to the nine follow-up questions. Badar's [tech lead review](tech-lead-review-v1.2.0.md) asked for the revisions in REQ-15, REQ-22 to REQ-26. Version 1.3.0 adds seven rules the PM confirmed on 2026-12-23 while the email-submission specification was refined (REQ-06, REQ-19 and REQ-27 to REQ-31; see [Open questions](#open-questions)). There is no parent PRD.

**Initiative placement.** The PM placed this POC under the Room booking initiative for administrative reasons only. The POC has no room-booking behaviour.

**Purpose.** Prove that a visitor can enter an email address on a simple web page, submit it, and have it saved reliably. The POC proves only this basic flow. It does not test design, scale or marketing value.

**Who uses it.** Only the internal teams of Tintash and the client, and invited stakeholders, through a shared link. It is not for the public or real customers. Nobody signs in.

**Out of scope.** Sign-in, a privacy notice, consent wording, confirmation emails, CAPTCHA, analytics, an admin panel or export, custom branding, checking that a mailbox exists, and sending addresses to any other system.

**Key result.**

- **OKR-1 — The pass test passes.** Ten test submissions are run: 6 valid and unique, 2 invalid, 1 empty and 1 duplicate. The POC passes only if all three hold: exactly 6 records are saved; the other 4 submissions save nothing new; every submission shows the correct message within 2 seconds. This is a pass/fail result, so it has no Passable/Good/Excellent bands. REQ-14, REQ-22 and REQ-26 make it executable.

**Operational commitment.** The page stays internal because it has no privacy or consent wording. The test data is deleted after the PM declares the POC ended (REQ-23), because the addresses may belong to real people.

**Nouns:**

- *visitor*: a person using the shared link.
- *page*: what the visitor sees and uses (fields, button, messages).
- *system*: what checks and stores entries behind the page.
- *entry*: what the visitor typed.
- *email address*: an entry after its leading and trailing whitespace is removed.
- *whitespace*: spaces, tabs and any other blank characters. Wherever this document says "spaces" about an entry, it means whitespace.
- *submission record*: one saved email address with its submission date and time.
- *Enter button*: the button labelled "Enter".

**Scope rule from the client.** Tamer's answers are the complete scope. For anything they do not cover, the team picks the simplest option without checking back. Each such choice is tagged `[ASSUMPTION: ...]` in this document.

## Invariants

- **INV-1 — Single page:** The POC shall consist of one web page.
- **INV-2 — Minimal form:** The page shall present one email input field and one button, and no other input.
- **INV-3 — One record per address:** The system shall store at most one submission record for each email address, compared without regard to upper and lower case.
- **INV-4 — Nothing leaves the system:** The system shall not send a submitted email address to any person or other system.

## Journeys and flows

### UJ-1 — Priya, a stakeholder, gets her address saved

1. Priya opens the shared link on her phone and sees the heading "Enter your email", one field showing "name@example.com", and an "Enter" button below it (REQ-01, REQ-02, REQ-03, REQ-15, REQ-16).
2. She types " priya@acme.com " and presses the Enter key on her keyboard (REQ-04, REQ-05).
3. The system removes the whitespace at the start and end and checks the format (REQ-06, REQ-19). The address is new, so the system saves one record with "priya@acme.com" and the submission date and time (REQ-10).
4. Within 2 seconds, still on the same page, the field clears and she sees "Thank you. Your email has been submitted." (REQ-11, REQ-13, REQ-14).

### UJ-2 — Omar fixes a mistyped address

1. Omar presses "Enter" with the field empty and sees "Please enter your email address." Nothing is saved (REQ-07, REQ-17).
2. He types "omar@acme" and presses "Enter". He sees "Please enter a valid email address." and not a browser pop-up. His entry stays in the field so he can correct it, and nothing is saved (REQ-08, REQ-17, REQ-19, REQ-20).
3. He corrects it to "omar@acme.com", submits, and continues as in UJ-1, beat 3.

### UJ-3 — Priya submits again

1. Priya later submits "Priya@Acme.com".
2. The system finds the address already stored, ignoring case. Nothing new is saved, the original record stays unchanged, and she sees "This email has already been submitted." (REQ-09, REQ-17, REQ-18).

### Alternate flow — the system cannot check or save, or does not answer

If the system cannot check for a duplicate or cannot save the record, or no result reaches the page within 2 seconds, the visitor's entry stays in the field and they see "Something went wrong. Please try again." (REQ-12, REQ-24). If the page cannot reach the system at all, that message shows at once, without waiting the 2 seconds (REQ-29). A result that arrives after the message is showing is ignored (REQ-27). If the save did go through, a retry shows "This email has already been submitted." (REQ-09).

```mermaid
flowchart TD
  A[Visitor submits entry] --> B[Remove leading and trailing whitespace]
  B --> C{Empty?}
  C -- yes --> E1["Please enter your email address. (entry kept)"]
  C -- no --> D{Valid single-address format?}
  D -- no --> E2["Please enter a valid email address. (entry kept)"]
  D -- yes --> F{Already stored, ignoring case?}
  F -- check fails --> E4["Something went wrong. Please try again. (entry kept)"]
  F -- yes --> E3["This email has already been submitted. (entry kept)"]
  F -- no --> G{Save succeeds?}
  G -- no --> E4
  G -- yes --> OK["Thank you. Your email has been submitted. (field cleared)"]
  A -. no result within 2 seconds .-> E4
```

## Requirements

- **REQ-01 — Heading:** The page shall show the heading "Enter your email".
- **REQ-02 — Email field:** The page shall show one input field with the placeholder text "name@example.com".
- **REQ-03 — Enter button:** The page shall show one button labelled "Enter" below the input field. [ASSUMPTION: "below" follows the call's "enter button below it".]
- **REQ-04 — Submit by button:** When the visitor presses the Enter button, the page shall submit the entry.
- **REQ-05 — Submit by keyboard:** When the visitor presses the keyboard Enter key while the input field has focus, the page shall submit the entry. [ASSUMPTION: the key acts only while the field has focus.]
- **REQ-06 — Trim the entry:** When the system receives an entry, the system shall remove the whitespace (spaces, tabs and other blank characters) at the start and end of the entry before it checks the entry.
- **REQ-07 — Empty entry:** IF the entry is empty after whitespace is removed, THEN the page shall show "Please enter your email address." and keep the entry in the field.
- **REQ-08 — Invalid format:** IF the email address does not meet the format rule in REQ-19, THEN the page shall show "Please enter a valid email address." and keep the entry in the field.
- **REQ-09 — Duplicate message:** IF the email address matches a stored email address without regard to upper and lower case, THEN the page shall show "This email has already been submitted." and keep the entry in the field. [ASSUMPTION: the entry stays in the field, as for the other rejected cases.]
- **REQ-10 — Save a new address:** When the system receives a valid email address that is not already stored, the system shall save one submission record that holds the email address and the submission date and time. [ASSUMPTION: the address is saved as entered after spaces are removed, without changing its case; the date and time come from the server clock, in UTC, at the moment of saving.]
- **REQ-11 — Confirm the save:** When the system saves a submission record, the page shall clear the input field and show "Thank you. Your email has been submitted."
- **REQ-12 — Check or save failure:** IF the system cannot check for a stored email address or cannot save the submission record, THEN the page shall keep the entry in the field and show "Something went wrong. Please try again."
- **REQ-13 — Same page:** The page shall show every result message on the same page, without going to another page.
- **REQ-14 (OKR-1) — Response time:** When the visitor presses the Enter button or the Enter key, the page shall show the result message within 2 seconds of that press.
- **REQ-15 — Browsers:** The page shall meet REQ-01 to REQ-14, REQ-20, REQ-24 and REQ-27 to REQ-30 in the latest stable Chrome, Safari, Firefox and Edge on desktop, Safari on iOS, and Chrome on Android. [ASSUMPTION: this set is what "current desktop and mobile browsers" means.]
- **REQ-16 — No sign-in:** The page shall accept submissions from anyone who has the link, without sign-in.
- **REQ-17 — No save on rejection:** IF the entry is empty, fails the format rule, or matches a stored email address, THEN the system shall not save a submission record.
- **REQ-18 — Original record kept:** IF the email address matches a stored email address, THEN the system shall keep the stored submission record unchanged.
- **REQ-19 — Format rule:** The system shall accept an email address as valid only when it has exactly one "@", at least one character before the "@", and a domain after the "@" that contains at least one dot, does not start or end with a dot, and has no empty part between dots. The address shall also contain no whitespace (spaces, tabs or other blank characters), commas or semicolons. For example, "omar@.com" and "omar@acme.com." are invalid. [ASSUMPTION: the simplest rule that matches the client's example "name@example.com". An entry that holds more than one address fails this rule, as the client requires.]
- **REQ-20 — Page messages only:** The page shall show the messages in this document instead of the browser's built-in validation messages.
- **REQ-21 — Simultaneous duplicates:** IF two submissions of the same new email address arrive at the same time, THEN the system shall save one submission record.
- **REQ-22 (OKR-1) — Pass test, records:** When the dev team runs the pass test against an empty table with 6 valid unique addresses, 2 invalid entries (one of them holding two addresses), 1 empty entry and 1 repeat of a saved address in different case, the system shall hold exactly 6 submission records at the end.
- **REQ-23 — Delete test data:** When the PM declares the POC ended in writing to Tamer, the dev team shall delete all submission records within 1 working day.
- **REQ-24 — No answer in time:** IF the page receives no result within 2 seconds of the button or key press, THEN the page shall keep the entry in the field and show "Something went wrong. Please try again."
- **REQ-25 — Simultaneous duplicate message:** IF the system does not save a submission because a simultaneous submission of the same email address was saved, THEN the page shall show "This email has already been submitted." to that visitor.
- **REQ-26 (OKR-1) — Pass test, messages:** When the dev team runs the pass test in REQ-22, the page shall show the correct message for each of the 10 submissions within 2 seconds of its press.
- **REQ-27 — Late result ignored:** IF a result reaches the page after the page shows "Something went wrong. Please try again." for that submission, THEN the page shall ignore that result and keep showing the error message.
- **REQ-28 — One submission at a time:** While a submission waits for its result, the page shall lock the input field and ignore further presses of the Enter button or the Enter key until a result message shows.
- **REQ-29 — Connection failure:** IF the page cannot reach the system, THEN the page shall keep the entry in the field and show "Something went wrong. Please try again." at once, without waiting the 2 seconds in REQ-24.
- **REQ-30 — Previous message cleared:** When the visitor starts a new submission, the page shall remove the message from the previous submission.
- **REQ-31 — No addresses in logs:** The system and the page shall not write a submitted entry or email address to any log.

## Rules, edge cases and failure modes

Rows 1 to 8 are the system's checks, in order; it stops at the first case that applies. Rows 9 to 11 are what the page does when no result comes in time, the system cannot be reached, or a result arrives late:

| # | Case | What the product does | Saves? | Field afterwards | REQ |
|---|---|---|---|---|---|
| 1 | Entry has whitespace at the start or end | Removes it, then continues | — | — | REQ-06 |
| 2 | Empty after trimming | "Please enter your email address." | No | Entry kept | REQ-07, REQ-17 |
| 3 | Fails the format rule (including several addresses) | "Please enter a valid email address." | No | Entry kept | REQ-08, REQ-17, REQ-19 |
| 4 | The duplicate check cannot run | "Something went wrong. Please try again." | No | Entry kept | REQ-12 |
| 5 | Address already stored, ignoring case | "This email has already been submitted." | No; original unchanged | Entry kept [ASSUMPTION] | REQ-09, REQ-17, REQ-18 |
| 6 | Save fails | "Something went wrong. Please try again." | No | Entry kept | REQ-12 |
| 7 | New valid address | "Thank you. Your email has been submitted." | One record | Cleared | REQ-10, REQ-11 |
| 8 | Same new address submitted twice at the same time | First: "Thank you. Your email has been submitted." Second: "This email has already been submitted." | One record | As in rows 7 and 5 | REQ-21, REQ-25 |
| 9 | No result reaches the page within 2 seconds | "Something went wrong. Please try again." A retry after a save that went through shows the duplicate message. | Possibly, if the save went through | Entry kept | REQ-24, REQ-09 |
| 10 | The page cannot reach the system | "Something went wrong. Please try again." at once | No | Entry kept | REQ-29 |
| 11 | A result arrives after the error message shows | Ignored; the error message stays | Possibly, if the save went through | Entry kept | REQ-27 |

While a submission waits for its result, the field is locked and further presses do nothing (REQ-28). A new submission removes the previous message (REQ-30). No log holds a submitted address (REQ-31).

Browser pop-up validation never replaces these messages (REQ-20).

## Instrumentation

No analytics (out of scope). OKR-1 is measured by running the pass test (REQ-22, REQ-26):

| What | How it is read | By whom |
|---|---|---|
| Starting state: the table is empty | Count the rows in the database table before the run | Dev team |
| Records saved (expected: exactly 6) | Count the rows after the run | Dev team |
| Nothing new saved by the 4 rejected submissions | Row count unchanged after each one; the duplicate's original record unchanged | Dev team |
| Correct message within 2 seconds for all 10 | Time from each button or key press to the message appearing (REQ-14, REQ-26) | Dev team |

## Seams

| Other side | What this POC needs from it | Owner | If unavailable |
|---|---|---|---|
| One database table | Stores each submission record (email address, submission date and time); the dev team reads it directly | Dev team | The visitor sees "Something went wrong. Please try again." and the entry stays in the field (REQ-12) |

## Product specifics

- **Messages:** exactly as quoted in REQ-07, REQ-08, REQ-09, REQ-11 and REQ-12.
- **Branding:** none. A plain page.

## Chunky story slice map

- **Story 1 — A visitor submits an address and it is saved.** Outcome: from the shared link, a visitor on any supported browser enters an address by button or Enter key, a record is saved, and they see the confirmation within 2 seconds. If the check or save fails, the system cannot be reached, or no result arrives within 2 seconds, their entry is kept and the page says so; the error shows at once when the system cannot be reached, and a result that arrives after the error is ignored. While a submission waits, the field is locked and further presses do nothing; a new submission removes the previous message; no log holds the address. Delivers UJ-1 and the failure flow.
- **Story 2 — Wrong or repeated entries are rejected.** Outcome: empty, invalid, several-address and duplicate entries save nothing and show their own message, and the 10-submission pass test passes. Delivers UJ-2 and UJ-3.
- **Outside the stories:** REQ-23 (delete test data) is an operational task the dev team does after the PM declares the POC ended.

**100% REQ Coverage Matrix**

| Item | Story |
|---|---|
| REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06 | Story 1 |
| REQ-07, REQ-08, REQ-09 | Story 2 |
| REQ-10, REQ-11, REQ-12, REQ-13 | Story 1 |
| REQ-14 (OKR-1), REQ-24 | Story 1 |
| REQ-27, REQ-28, REQ-29, REQ-30, REQ-31 | Story 1 |
| REQ-15, REQ-16 | Story 1 |
| REQ-17, REQ-18, REQ-19, REQ-20, REQ-21, REQ-25 | Story 2 |
| REQ-22 (OKR-1), REQ-26 (OKR-1) | Story 2 |
| REQ-23 | Outside the stories (operational, after the PM declares the end) |
| INV-1, INV-2, INV-4 | Story 1 |
| INV-3 | Story 2 |

Every REQ, all three OKR-1 measurements and every invariant has an owner. Nothing is uncovered.

## Open questions

No open questions remain. Tamer [answered all nine in writing](../../distill-sources/tamer-answers-oq1-oq9.md), and said anything not covered should take the simplest option. Answers and where they landed:

| Question | Answer (summary) | Lands in |
|---|---|---|
| OQ-1 Purpose | Prove entry, submit and reliable save; nothing more | Context |
| OQ-2 Visitor | Internal teams (Tintash and the client) and invited stakeholders by shared link; no login; current desktop and mobile browsers | Context, REQ-15, REQ-16 |
| OQ-3 Success | 10-submission pass test | OKR-1, REQ-14, REQ-22, REQ-26, Instrumentation |
| OQ-4 One or many | One per submission; several count as invalid | REQ-19 |
| OQ-5 Destination | One database table with address and date/time; nothing sent elsewhere; read directly | REQ-10, INV-4, Seams |
| OQ-6 After submit | Same page, field clears, thank-you message; on failure entry kept with error | REQ-11, REQ-12, REQ-13 |
| OQ-7 Validation | Format only, after trimming; empty and invalid messages; entry stays | REQ-06, REQ-07, REQ-08, REQ-17, REQ-19 |
| OQ-8 Duplicates | Stored once ignoring case; original unchanged; duplicate message | INV-3, REQ-09, REQ-17, REQ-18, REQ-21, REQ-25 |
| OQ-9 Page and exclusions | Heading, placeholder, "Enter" button and key; exclusion list; internal only; test data deleted at end (end declared by the PM, per the tech lead review) | REQ-01 to REQ-05, REQ-23, Context |

### Changes in v1.3.0

The PM, Farooq Asif, confirmed these rules on 2026-12-23 while the email-submission specification was refined (draft spec commit 05c67cc). Tamer's answers did not cover them. Badar approved v1.3.0 as tech lead ([review](tech-lead-review-v1.3.0.md)), and Tamer (Merit) approved it on a call on 2026-12-23.

| Rule confirmed by the PM | Lands in |
|---|---|
| A result that arrives after "Something went wrong" is showing is ignored | REQ-27, Rules row 11 |
| Tabs and other whitespace count as spaces, in trimming and in the format rule | REQ-06, REQ-19, Nouns, Rules row 1 |
| While a submission waits, further presses do nothing and the field is locked until a message shows | REQ-28 |
| When the connection fails, the error shows at once instead of after 2 seconds | REQ-29, Rules row 10, Alternate flow |
| The previous message disappears when a new submission starts | REQ-30 |
| Logs never contain the email address | REQ-31 |
| A dot at the start or end of the domain makes the address invalid ("omar@.com", "omar@acme.com.") | REQ-19 |
