---
tracker_id: "TEST-9"
remote: "https://tintash.atlassian.net/browse/TEST-9"
id: 1
type: story
title: "Submit an email address"
parent: "epic-email-submission"
covers: ["REQ-01", "REQ-02", "REQ-03", "REQ-04", "REQ-05", "REQ-06", "REQ-09", "REQ-10", "REQ-11", "REQ-12", "REQ-13", "REQ-14", "REQ-16", "REQ-19", "REQ-24", "REQ-26", "REQ-27", "REQ-28", "REQ-29", "REQ-30", "REQ-31", "INV-1", "INV-2", "INV-4"]
after: []
refined: false
hitl: false
risk: medium
tracker_status: in-progress
---

# Submit an email address

## Description

A visitor enters an email address on one page, and it is saved reliably.

## Requirements

Acceptance criteria. Published from bdd-scenarios.md - do not edit here.

```gherkin
Feature: Submit an email address
  A visitor enters an email address on one page, and it is saved reliably.

  @scenario:EMAIL-SUBMIT-001
  Scenario: The page shows only what is needed to submit
    When a visitor opens the shared link
    Then the page shows the heading "Enter your email"
    And the page shows one empty field with the placeholder "name@example.com"
    And the page shows one button labelled "Enter" below the field
    And the page has no other field or button

  @scenario:EMAIL-SUBMIT-002
  Scenario: Submit a new email address with the Enter button
    Given "priya@acme.com" has no submission record
    And the visitor has typed "priya@acme.com"
    When the visitor presses the Enter button
    Then one submission record is saved for "priya@acme.com"
    And within 2 seconds the page shows "Thank you. Your email has been submitted."
    And the field is cleared
    And the visitor is still on the same page

  @scenario:EMAIL-SUBMIT-003
  Scenario: Submit a new email address with the keyboard Enter key
    Given "priya@acme.com" has no submission record
    And the visitor has typed "priya@acme.com" and the field has focus
    When the visitor presses the keyboard Enter key
    Then one submission record is saved for "priya@acme.com"
    And the page shows "Thank you. Your email has been submitted."

  @scenario:EMAIL-SUBMIT-004
  Scenario: Submit without signing in
    Given a visitor who has not signed in to anything
    When the visitor opens the shared link and submits "priya@acme.com"
    Then one submission record is saved for "priya@acme.com"
    And the visitor is never asked to sign in

  @scenario:EMAIL-SUBMIT-005
  Scenario: Remove spaces around the entry
    Given "priya@acme.com" has no submission record
    When the visitor submits "{space}priya@acme.com{space}{space}"
    Then one submission record is saved for "priya@acme.com" without the spaces

  @scenario:EMAIL-SUBMIT-006
  Scenario: Keep the typed case and record the time of saving in UTC
    Given "priya@acme.com" has no submission record
    And the server clock reads 2026-12-23 09:30:00 UTC
    When the visitor submits "Priya@Acme.com"
    Then the submission record holds the email address "Priya@Acme.com"
    And its submission date and time is 2026-12-23 09:30:00 UTC

  @scenario:EMAIL-SUBMIT-007
  Scenario: The system cannot check for a stored email address
    Given the system cannot look up submission records
    When the visitor submits "priya@acme.com"
    Then the page shows "Something went wrong. Please try again."
    And the entry "priya@acme.com" stays in the field
    And no submission record is saved

  @scenario:EMAIL-SUBMIT-008
  Scenario: The system cannot save the submission record
    Given "priya@acme.com" has no submission record
    And the system can look up submission records but cannot save them
    When the visitor submits "priya@acme.com"
    Then the page shows "Something went wrong. Please try again."
    And the entry "priya@acme.com" stays in the field
    And no submission record is saved

  @scenario:EMAIL-SUBMIT-009
  Scenario: No result arrives within 2 seconds
    Given the system will not answer within 2 seconds
    When the visitor submits "priya@acme.com"
    Then 2 seconds after the press the page shows "Something went wrong. Please try again."
    And the entry "priya@acme.com" stays in the field
    And the visitor can submit again

  @scenario:EMAIL-SUBMIT-010
  Scenario: The connection fails before 2 seconds have passed
    Given the page cannot connect to the system
    When the visitor submits "priya@acme.com"
    Then the page shows "Something went wrong. Please try again." as soon as the connection fails
    And the entry "priya@acme.com" stays in the field

  @scenario:EMAIL-SUBMIT-011
  Scenario: A result that arrives after the error message is ignored
    Given the visitor submitted "priya@acme.com" and no result arrived within 2 seconds
    And the page shows "Something went wrong. Please try again."
    When the result of that submission arrives
    Then the page still shows "Something went wrong. Please try again."
    And the entry "priya@acme.com" stays in the field

  @scenario:EMAIL-SUBMIT-012
  Scenario: Retry after a save that went through without an answer in time
    Given the visitor submitted "priya@acme.com" and saw the error message after 2 seconds
    And the submission record for "priya@acme.com" was saved
    When the visitor submits "priya@acme.com" again
    Then the page shows "This email has already been submitted."
    And there is still one submission record for "priya@acme.com"

  @scenario:EMAIL-SUBMIT-013
  Scenario Outline: Pressing again while a submission is waiting does nothing
    Given the visitor has submitted "priya@acme.com" and no message is showing yet
    When the visitor presses <control> again
    Then no second submission is sent
    And the field cannot be changed until a message shows
    And when the record is saved the page shows "Thank you. Your email has been submitted."

    Examples:
      | control                                           |
      | the Enter button                                  |
      | the keyboard Enter key while the field has focus  |

  @scenario:EMAIL-SUBMIT-014
  Scenario: The previous message disappears when a new submission starts
    Given the page shows "Please enter a valid email address."
    When the visitor submits a corrected entry
    Then the page shows no message until the new submission has a result

  @scenario:EMAIL-SUBMIT-015
  Scenario: A submitted email address goes nowhere else
    Given "priya@acme.com" has no submission record
    When the visitor submits "priya@acme.com"
    Then one submission record is saved for "priya@acme.com"
    And the email address is not sent to any person or other system

  @scenario:EMAIL-SUBMIT-016
  Scenario Outline: A failure is logged without the email address
    Given the system cannot <action> submission records
    When the visitor submits "priya@acme.com"
    Then one failure is logged with the step "<step>"
    And the log entry holds only the time, the step, an error code and a random request ID
    And the log does not contain "priya@acme.com"

    Examples:
      | action  | step   |
      | look up | lookup |
      | save    | save   |

  @scenario:EMAIL-SUBMIT-017
  Scenario Outline: Remove tabs and other whitespace around the entry
    Given "priya@acme.com" has no submission record
    When the visitor submits "<entry>"
    Then one submission record is saved for "priya@acme.com" without the whitespace

    Examples:
      | entry                      |
      | {tab}priya@acme.com        |
      | priya@acme.com{tab}{space} |
      | {nbsp}priya@acme.com       |
      | {bom}priya@acme.com        |

  @scenario:EMAIL-SUBMIT-018
  Scenario Outline: No log holds a submitted entry or email address
    Given <precondition>
    When the visitor submits "<entry>"
    Then the page shows "<message>"
    And no log written by the page, the system or the database contains "<entry>"
    And no log contains the entry in lower case

    Examples:
      | precondition                                  | entry          | message                                   |
      | "priya@acme.com" has no submission record     | priya@acme.com | Thank you. Your email has been submitted. |
      | a submission record for "priya@acme.com"      | Priya@Acme.com | This email has already been submitted.    |
      | "omar@acme" is not a valid email address      | omar@acme      | Please enter a valid email address.       |

  @scenario:EMAIL-SUBMIT-019
  Scenario: The connection drops after the entry was sent and saved
    Given "priya@acme.com" has no submission record
    And the connection will drop after the system receives the entry
    When the visitor submits "priya@acme.com"
    And the system saves the submission record for "priya@acme.com"
    Then the page shows "Something went wrong. Please try again." as soon as the connection drops
    And the entry "priya@acme.com" stays in the field
    When the visitor submits "priya@acme.com" again
    Then the page shows "This email has already been submitted."
    And there is still one submission record for "priya@acme.com"

  @scenario:EMAIL-SUBMIT-020
  Scenario Outline: A failing database step leaves no address in any log
    Given the database is set up as the specification requires
    And the database will <failure>
    When the visitor submits "Priya@Acme.com"
    Then the page shows "Something went wrong. Please try again."
    And no log written by the page, the system or the database contains "Priya@Acme.com"
    And no log contains "priya@acme.com"

    Examples:
      | failure                                  |
      | refuse the duplicate check with an error |
      | refuse the save with an error            |
      | stop the save because it takes too long  |

  @scenario:EMAIL-SUBMIT-021
  Scenario: A late result does not affect a newer submission
    Given the visitor submitted "priya@acme.com" and saw the error message after 2 seconds
    And the visitor changed the entry to "omar@acme.com" and submitted it
    And the second submission is still waiting
    When the result "saved" of the first submission arrives
    Then the page shows no message
    And the entry "omar@acme.com" stays in the field, which is still locked
    When the result "duplicate" of the second submission arrives in time
    Then the page shows "This email has already been submitted."
    And the entry "omar@acme.com" stays in the field

  @scenario:EMAIL-SUBMIT-022
  Scenario Outline: The entry never appears in a URL
    Given <script state>
    And the visitor has typed "priya@acme.com"
    When the visitor presses the Enter button
    Then no URL requested by the browser contains "priya" or "acme.com"

    Examples:
      | script state                      |
      | the page's script has loaded      |
      | the page's script failed to load  |

  @scenario:EMAIL-SUBMIT-023
  Scenario Outline: The system stops waiting for a slow database
    Given the database does not answer the <step>
    When the system receives the entry "priya@acme.com"
    Then 2 seconds later the result is failed
    And no further database step starts for that submission
    And one failure is logged with the step "<step>" and the code "TIMEOUT"

    Examples:
      | step   |
      | lookup |
      | save   |

  @scenario:EMAIL-SUBMIT-024
  Scenario Outline: The field can be used again when a message shows
    Given the visitor submitted an entry with the keyboard Enter key
    When the page shows "<message>"
    Then the field can be changed
    And the field still has focus
    And pressing the keyboard Enter key submits the entry in the field

    Examples:
      | message                                   |
      | Thank you. Your email has been submitted. |
      | Please enter a valid email address.       |
      | This email has already been submitted.    |
      | Something went wrong. Please try again.   |

  @scenario:EMAIL-SUBMIT-025
  Scenario: The record is saved but the database's reply is lost
    Given "priya@acme.com" has no submission record
    And the database will save the record but its reply will not reach the system
    When the visitor submits "priya@acme.com"
    Then the page shows "Something went wrong. Please try again."
    And the entry "priya@acme.com" stays in the field
    When the visitor submits "priya@acme.com" again
    Then the page shows "This email has already been submitted."
    And there is still one submission record for "priya@acme.com"
```

## Verification

Verify: `npm run verify:bdd` passes, the tech lead has signed off, and QA has checked staging.

## References

- spec - .github/skills/email-submission/bdd-scenarios.md, Feature: Submit an email address
- prd - _bmad-output/initiative-room-booking/prd-epic-email-entry-poc/prd-epic-email-entry-poc.md (v1.3.0): REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-16, REQ-19, REQ-24, REQ-26, REQ-27, REQ-28, REQ-29, REQ-30, REQ-31, INV-1, INV-2, INV-4
