---
tracker_id: "TEST-10"
remote: "https://tintash.atlassian.net/browse/TEST-10"
id: 2
type: story
title: "Reject wrong or repeated entries"
parent: "epic-email-submission"
covers: ["REQ-07", "REQ-08", "REQ-09", "REQ-11", "REQ-13", "REQ-14", "REQ-17", "REQ-18", "REQ-19", "REQ-20", "REQ-21", "REQ-22", "REQ-25", "REQ-26", "INV-3", "OKR-1"]
after: [1]
refined: false
hitl: false
risk: medium
tracker_status: in-progress
---

# Reject wrong or repeated entries

## Description

Empty, invalid and repeated entries save nothing, and the visitor sees why.

## Requirements

Acceptance criteria. Published from bdd-scenarios.md - do not edit here.

```gherkin
Feature: Reject wrong or repeated entries
  Empty, invalid and repeated entries save nothing, and the visitor sees why.

  @scenario:EMAIL-REJECT-001
  Scenario Outline: Reject an empty entry
    When the visitor submits "<entry>"
    Then the page shows "Please enter your email address."
    And the entry "<entry>" stays in the field
    And no submission record is saved

    Examples:
      | entry          |
      |                |
      | {space}{space} |

  @scenario:EMAIL-REJECT-002
  Scenario Outline: Reject an entry that fails the format rule
    When the visitor submits "<entry>"
    Then the page shows "Please enter a valid email address."
    And the entry "<entry>" stays in the field
    And no submission record is saved

    Examples:
      | entry                             | reason                          |
      | omar.acme.com                     | no "@"                          |
      | omar@@acme.com                    | more than one "@"               |
      | @acme.com                         | nothing before the "@"          |
      | omar@                             | no domain                       |
      | omar@acme                         | no dot in the domain            |
      | omar@acme..com                    | empty part between dots         |
      | omar@.com                         | empty first part of the domain  |
      | omar@acme.com.                    | empty last part of the domain   |
      | omar{space}ali@acme.com           | space inside                    |
      | omar,ali@acme.com                 | comma                           |
      | omar;ali@acme.com                 | semicolon                       |
      | omar@acme.com,priya@acme.com      | two addresses with a comma      |
      | omar@acme.com;priya@acme.com      | two addresses with a semicolon  |
      | omar@acme.com{space}priya@acme.com | two addresses with a space    |

  @scenario:EMAIL-REJECT-003
  Scenario Outline: Accept an entry that just meets the format rule
    Given "<entry>" has no submission record
    When the visitor submits "<entry>"
    Then one submission record is saved for "<entry>"
    And the page shows "Thank you. Your email has been submitted."

    Examples:
      | entry                    | reason                              |
      | a@b.c                    | shortest possible parts             |
      | omar@mail.acme.co.uk     | several dots in the domain          |
      | omar.ali+test@acme.com   | dot and plus sign before the "@"    |
      | omar{zwsp}ali@acme.com   | a zero-width space is not whitespace |

  @scenario:EMAIL-REJECT-004
  Scenario Outline: Treat tabs and other whitespace like spaces when rejecting
    When the visitor submits "<entry>"
    Then the page shows "<message>"
    And the entry "<entry>" stays in the field unchanged
    And no submission record is saved

    Examples:
      | entry                  | message                             |
      | {tab}{nbsp}            | Please enter your email address.    |
      | omar{tab}ali@acme.com  | Please enter a valid email address. |
      | omar{nbsp}ali@acme.com | Please enter a valid email address. |

  @scenario:EMAIL-REJECT-005
  Scenario Outline: Show the page's own message instead of the browser's
    When the visitor submits "<entry>"
    Then the page shows "<message>"
    And the browser shows no built-in validation message

    Examples:
      | entry     | message                             |
      |           | Please enter your email address.    |
      | omar@acme | Please enter a valid email address. |

  @scenario:EMAIL-REJECT-006
  Scenario: Correct a rejected entry and submit it
    Given "omar@acme.com" has no submission record
    And the visitor submitted "omar@acme" and saw "Please enter a valid email address."
    When the visitor corrects the entry to "omar@acme.com" and submits it
    Then one submission record is saved for "omar@acme.com"
    And the page shows "Thank you. Your email has been submitted."

  @scenario:EMAIL-REJECT-007
  Scenario Outline: Reject an email address that is already stored
    Given a submission record for "priya@acme.com" saved at 2026-12-23 09:30:00 UTC
    When the visitor submits "<entry>"
    Then the page shows "This email has already been submitted."
    And the entry "<entry>" stays in the field
    And there is still one submission record for that email address
    And it still holds "priya@acme.com" and 2026-12-23 09:30:00 UTC

    Examples:
      | entry          |
      | priya@acme.com |
      | Priya@Acme.com |

  @scenario:EMAIL-REJECT-008
  Scenario: Two visitors submit the same new email address at the same time
    Given "priya@acme.com" has no submission record
    When one visitor submits "priya@acme.com" and another submits "PRIYA@acme.com" at the same time
    Then one submission record is saved
    And one visitor sees "Thank you. Your email has been submitted."
    And the other visitor sees "This email has already been submitted."

  @scenario:EMAIL-REJECT-009
  Scenario Outline: Reject a wrong entry before looking up stored addresses
    Given the system cannot look up submission records
    When the visitor submits "<entry>"
    Then the page shows "<message>"

    Examples:
      | entry     | message                             |
      |           | Please enter your email address.    |
      | omar@acme | Please enter a valid email address. |

  @scenario:EMAIL-REJECT-010
  Scenario: Pass the 10-submission test
    Given there are no submission records
    When these entries are submitted one after another:
      | entry                        | message                                   |
      | one@example.com              | Thank you. Your email has been submitted. |
      | two@example.com              | Thank you. Your email has been submitted. |
      | three@example.com            | Thank you. Your email has been submitted. |
      | four@example.com             | Thank you. Your email has been submitted. |
      | five@example.com             | Thank you. Your email has been submitted. |
      | six@example.com              | Thank you. Your email has been submitted. |
      | seven@example                | Please enter a valid email address.       |
      | a@example.com, b@example.com | Please enter a valid email address.       |
      |                              | Please enter your email address.          |
      | ONE@example.com              | This email has already been submitted.    |
    Then the page shows the listed message for each one within 2 seconds of its press
    And the last 4 submissions save nothing new
    And there are exactly 6 submission records
    And the submission record for "one@example.com" is unchanged

  @scenario:EMAIL-REJECT-011
  Scenario Outline: Refuse a request the page would not send
    When the system receives a request with <content>
    Then the system answers with the error status <status> and an empty body
    And no submission record is saved
    And one failure is logged with the step "request" and the code "<status>"
    And no log contains any part of the request's content

    Examples:
      | content                                  | status |
      | text that is not valid JSON              | 400    |
      | JSON without an entry                    | 400    |
      | a number instead of a text entry         | 400    |
      | an empty value instead of a text entry   | 400    |
      | more than 100 KB                         | 413    |

  @scenario:EMAIL-REJECT-012
  Scenario: An entry too large for one request
    When the visitor submits an entry larger than 100 KB
    Then the page shows "Something went wrong. Please try again."
    And the entry stays in the field
    And no submission record is saved
```

## Verification

Verify: `npm run verify:bdd` passes, the tech lead has signed off, and QA has checked staging.

## References

- spec - .github/skills/email-submission/bdd-scenarios.md, Feature: Reject wrong or repeated entries
- prd - _bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md (v1.3.0): REQ-07, REQ-08, REQ-09, REQ-11, REQ-13, REQ-14, REQ-17, REQ-18, REQ-19, REQ-20, REQ-21, REQ-22, REQ-25, REQ-26, INV-3, OKR-1
