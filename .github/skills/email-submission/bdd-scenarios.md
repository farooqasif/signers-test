# Email Submission BDD Scenarios

**Draft update, not approved.** Fixes from the spec review of 2026-12-23.

## Conventions

- Every scenario has one repository-unique tag, `@scenario:<BC>-<CAPABILITY>-<nnn>`. Tests reference it as `[BDD:<scenario-id>]`.
- In entries, `{space}`, `{tab}` and `{nbsp}` stand for one space, one tab and one non-breaking space. `{bom}` is U+FEFF and `{zwsp}` is U+200B.
- "The error message" is always "Something went wrong. Please try again."

## Sources

Every scenario traces to the approved PRD v1.3.0 through the rules in
`SKILL.md`. The rules for EMAIL-SUBMIT-010, -011, -013, -014, -016, -017, -018
and EMAIL-REJECT-004 (REQ-06, REQ-19 and REQ-27 to REQ-31) were confirmed by
Farooq (PM) on 2026-12-23 and added to the PRD in v1.3.0. EMAIL-SUBMIT-019
comes from the tech lead review of PRD v1.3.0, note 2. EMAIL-SUBMIT-020 to -025
and EMAIL-REJECT-011 and -012 come from the spec review of 2026-12-23.

## Confirmed by Farooq (PM) on 2026-12-23

| Scenario | Open item | Rule |
|---|---|---|
| EMAIL-SUBMIT-025 | OI-3, resolved | A save can succeed although the database's reply is lost (BR-13) |
| EMAIL-REJECT-012 | OI-6, resolved | An entry too large for one request gets the error message (BR-24) |

## Feature: Submit an email address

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

## Feature: Reject wrong or repeated entries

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
