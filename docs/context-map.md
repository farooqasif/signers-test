# Context Map

## Purpose

This document records confirmed relationships between bounded contexts. It
describes ownership and information exchange without sharing internal models or
prematurely fixing transport details.

The project has one bounded context, `email-submission`, so there are no
context relationships and no cross-BC journeys. Its database table is its own
storage.

## Context Relationships

Relationship IDs are stable, repository-unique kebab-case identifiers.

| Relationship ID | Provider/Owner BC ID | Consumer BC ID | Information or decision exchanged | Source of truth | Consistency expectation | Candidate interaction | Translation/ACL | Status |
|---|---|---|---|---|---|---|---|---|

## Cross-BC Journeys

Journey IDs are stable, repository-unique kebab-case identifiers.

| Journey ID | Journey | Participating BC IDs | Entry point | Business outcome | Validation artifact |
|---|---|---|---|---|---|

## Open Relationship Gaps

| ID | Relationship | Gap | Owner | Disposition |
|---|---|---|---|---|
