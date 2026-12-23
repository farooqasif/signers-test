

# hGATE Project Instructions

## Spec-First Invariant

Specifications lead implementation. Source-code behavior must not diverge from
the owning BC's approved `SKILL.md`, `domain-model.md`, `bdd-scenarios.md`,
decisions, and ACL contracts.

Every BDD Scenario and Scenario Outline has a stable
`@scenario:<BC>-<CAPABILITY>-<NNN>` ID. Executable tests that protect the
scenario reference it as `[BDD:<scenario-id>]`. IDs are never renumbered or
reused. In TypeScript/Jest projects, run `npm run verify:bdd` before completing
implementation, enhancement, or full-review work; this deterministic gate must
pass in CI.

Initial implementation and behavioral enhancement also follow
`tools/bdd-traceability/signoff-loop.md`. Run relevant Jest tests and the
repository-wide verifier against a clean candidate revision, present
module-specific evidence to the human, and obtain explicit sign-off or requested
changes. Repeat after spec-first and test-first corrections. Store each
completed immutable record under
`docs/verification/bdd-signoffs/<module-slug>/`; verifier success alone is not
human approval.

After BDD scope is approved, `bc-implementation` and behavioral
`bc-enhancement` must ask whether the human wants optional Goal 3 business-logic
verification for the current BC change. Goal 3 uses independent
`properties.md` claims, `[PROP:<ID>]` Jest references, the
`tools/business-verification` verifier, and a separate human sign-off. If the
human declines, record the scoped rationale in the BC's `decisions.md` and
create no skipped artifact. This choice is optional at every adoption level.

Before starting new work, reconcile any code changed outside an agent-governed
hGATE session. Do not silently treat manually changed code as the new
specification. The user must confirm whether each behavioral change is intended,
and the owning BC's specification must be synchronized before work continues.

## Mandatory Session Start Protocol

At the start of every session, before doing any project work, ask:

> Have there been any manual code changes made directly outside an agent session
> since the last synchronized hGATE session?

Ask this question even when the working tree appears clean. Manual changes may
already be committed.

### If the user says yes

1. Require the commit hash of the first commit containing manual changes.
2. If manual changes are uncommitted, stop and ask the user to commit them first.
   Do not inspect a partial moving diff as the synchronization baseline.
3. Show recent history to help identify the boundary:

   ```bash
   git log --oneline -10
   ```

4. Inspect the complete committed range:

   ```bash
   git diff <first-manual-commit>^..HEAD
   ```

5. Inventory every affected BC and classify each change using the shared
   checklist in `docs/change-classification.md` (Implementation-detail vs.
   Behavioral). When uncertain, classify as Behavioral.

6. For every possible behavioral change:

   - Explain the observed behavior difference with file and diff evidence.
   - Ask the user whether the behavior is intended.
   - Do not infer intent from the fact that the code was committed.

7. Reconcile each affected BC separately:

   - If the behavioral change is intended, use `bc-enhancement` for the owning
     BC to update its specification first, verify the implementation, update
     tests, and remove contradictory ghost behavior.
   - If the behavioral change is not intended, use `bc-enhancement` to restore
     implementation conformance with the approved specification.
   - If ownership or BC boundaries are unclear, stop and use
     `domain-exploration`.
   - If several BCs are affected, use one forked reconciliation session per BC.

8. Do not start unrelated new work until every behavioral change is reconciled
   or explicitly deferred with an owner and risk accepted by the user.
9. State that specification synchronization is complete and list:

   - Commit range inspected
   - Affected BCs
   - Implementation-only changes
   - Behavioral changes and user confirmations
   - Specification/test files synchronized
   - Explicitly deferred items

### If the user says no

1. Check for uncommitted changes:

   ```bash
   git status --short
   ```

2. If uncommitted changes exist, stop. Ask the user to commit them and answer the
   opening question again. Do not assume the changes came from an agent session.
3. Check for local commits not present on the branch upstream:

   ```bash
   git log @{upstream}..HEAD --oneline 2>/dev/null || echo "No upstream configured for this branch"
   ```

4. If the branch has no upstream, state that clearly and compare against the
   confirmed base branch instead:

   ```bash
   git log origin/<base-branch>..HEAD --oneline
   ```

5. If unpushed/local commits exist, show them and ask whether they were produced
   entirely by synchronized agent sessions.
6. If any commit includes manual work, return to the **user says yes** protocol
   and require the first manual commit hash.
7. Proceed only when:

   - The working tree is clean
   - Local commits have been classified
   - No unreviewed manual behavioral change remains

## Decision and Lifecycle Ownership

- BC decisions: `.github/skills/<bc-name>/decisions.md`
- BC lifecycle: `.github/skills/<bc-name>/status.md`
- Optional BC universal claims: `.github/skills/<bc-name>/properties.md`
- Workflow-skill decisions: `decisions.md` beside that skill's `SKILL.md`
- Cross-cutting decisions: one ADR per decision under `docs/adr/`

Do not maintain a global append-only decisions file or mutable lifecycle table.

## Lifecycle Gate Evidence

A BC enters a lifecycle state only when every required gate of that transition
in `.github/skills/hgate-guide/references/lifecycle-gates.md` passes. Record one
row per gate in the BC `status.md` `## Gate Evidence` table (kind `H` human
with named signer and role, `D` tool result, `R` record only), then the
Transition History row, then change `lifecycle:`. Rows are append-only.
`npm run verify:spec` fails on missing or failed gates (`HGS` codes).
`bc-review` reports persist under `docs/verification/bc-reviews/<bc>/`.

Open Items rows carry an `ID` (`G<n>` shared with the domain/context maps, or
local `OI-<n>`). When a gap is resolved, update its disposition in every table
that lists it. Gap drift prints as `HGW001`/`HGW002` in a trailing
`WARNINGS (n)` block; warnings do not fail commands but must be cleared.

## Canonical Project Projection

Authoritative Markdown remains the source of truth:

- `docs/domain-map.md` owns confirmed domains, BC identities, classifications,
  boundary roles, capabilities, and ownership.
- `docs/context-map.md` owns relationships and cross-BC journeys.
- `.github/skills/<bc-name>/` owns the BC specification, domain model, ACLs,
  decisions, and lifecycle `status.md`.

Maintain one derived machine-readable projection at
`docs/hgate-project.json`. Viewer and automation tooling should prefer this
file, while continuing to support legacy Markdown projects. The projection is
not an independent decision or lifecycle artifact.

Schema version 2 has top-level `project`, `domains`, `boundedContexts`,
`relationships`, `journeys`, `gaps`, and `diagnostics`. Use stable repository-unique kebab-case IDs.
Each BC projects its name, domain ID, classification
(`CORE|SUPPORTING|GENERIC|UNCONFIRMED`), boundary role
in `role` (`PRIMARY|SHARED|SUPPORTING|UNCONFIRMED`), lifecycle from `status.md`,
`owns`, `doesNotOwn`, capabilities, structured ports
(`name`, `direction`, `purpose`, `contract`), ACLs
(`name`, `system`, `direction`, `file`), source artifact paths, and, from
`status.md` and `docs/verification/`, `transitions`, `gates`, `blockers`,
`nextSkill`, `openItems`, `stats`, and `signoffs`. Relationships project `id`, `from`, `to`, `information`, `sourceOfTruth`,
`consistency`, `interaction`, `translationAcl`, and `status`. Journeys project
`id`, `name`, `boundedContextIds`, `entryPoint`, `outcome`, and
`validationArtifact`.

Never edit the projection by hand. Generate it with
`npm run project:sync` (`node tools/project-projection/generate.mjs --root .`)
when projected authoritative information changes; the generator orders by
stable ID (nested ports and ACLs by name), omits timestamps, and validates
against `docs/hgate-project.schema.json`. `npm run project:check` exits non-zero
on drift. Do not report the workflow complete with a stale or invalid
projection. When information is undecided,
resolve it in the owning Markdown artifact or use an allowed `UNCONFIRMED`
value; never decide it directly in JSON.

`npm run project:status` writes the git-derived, gitignored
`.hgate/status.json` (per-BC changes at each transition, since the last
transition, since the previous commit, and uncommitted). Never commit it. To
review state, open `tools/gherkin-viewer/index.html` and pick the project
folder (Board tab, drift banner, per-BC timeline).

## Guided Workflow

Use `hgate-guide` when the correct workflow stage is unclear. It recommends one
next skill but does not invoke it or advance lifecycle automatically.

Run these in separate forked contexts:

- `domain-exploration`
- `architecture-decision-exploration`
- `bc-refinement`
- `bc-implementation`
- `bc-enhancement`
- `cross-bc-validation`

Keep each BC refinement, implementation, review, or enhancement session scoped
to one BC. Cross-BC validation may inspect several BCs but must not implement
fixes.

## Tintash pipeline: who does what

- Run the whole flow with `/pipeline`. It works out the stage from the project's files
  (`node tools/pipeline/state.mjs`), starts the next step and stops at every gate.
- BMad covers call notes to the approved PRD. hGATE covers everything after it.
  The PRD in `_bmad-output/` is input to hGATE, not the behavioural specification.
- Do not start `domain-exploration` until the user confirms the PRD is approved.
- Do not use `bmad-build`, `bmad-build-auto` or `bmad-agent-dev` for product code.
  Use `bc-implementation` for a new bounded context, `bc-enhancement` for a built one.
- Sofia (`bmad-agent-po`) only publishes copies of the approved scenarios.
  Check them with `npm run verify:tickets`.
- A business rule discovered while writing scenarios goes back to the PRD owner
  for confirmation before it is approved.
- If the PRD and an approved specification disagree, stop and ask.
- Only the PM and the tech lead named in `.tintash-team.json` sign gates, each checked through
  the GitHub account signed in on this machine. Before recording any approval, run
  `node tools/pipeline/team.mjs check --role <pm|tech-lead>`. If it fails, do not record the
  approval or accept a typed name: say the gate waits on that person and stop at the gate.
  Never edit `.tintash-team.json` by hand; use `team.mjs init`, `set` or `bind`.
- Keep BMad's planning files in an initiative folder (`_bmad-output/initiative-<slug>/`)
  so each bounded context can be its own epic. Set `active_initiative` to it before
  the PRD is written.
- Every core business rule in a bounded context's `SKILL.md` needs at least one
  scenario before the context is approved.
- Refine a bounded context only when it is next to be built: `verify:bdd` checks
  the whole repository, so a refined context without tests blocks every sign-off.
- `verify:spec --phase implementation` needs a "Sequelize Models" section in
  `domain-model.md` that says tenant or public schema. If the project has no
  Sequelize, write that section saying so.
- Run `cross-bc-validation` for each journey before QA. Its findings block release.

## Tintash pipeline: tickets and their status

These steps run in the main session, after a forked hGATE skill has returned.
Each one needs the PM's yes in this conversation. Never publish or move a ticket
without it. Use the `bmad-agent-po` skill for every tracker change.

1. **Spec approved: write the stories.** When a bounded context reaches `REFINED`
   or `SPEC_REVIEWED`, ask: "Write the stories for <bc> now?" On yes: create or
   update one epic for the bounded context and one story per Feature as local
   files, run `npm run verify:tickets -- <bc>` until it passes, and show the PM
   the list.
   **Then ask where to upload them:** "Upload these to Jira, to Linear, or keep
   them local for now?" Ask this even when only one tracker is set up.
   - If the epic's Notes already have a `Decision: tracker is ...` line, the
     bounded context was published before. Say which tracker it uses and offer
     only that one or keep local. Never move a published epic to the other tracker.
   - Each tracker's settings live in `_bmad/custom/trackers/<jira|linear>.toml`.
     Before publishing, copy the chosen one to
     `_bmad/custom/ticketing-store-config.toml`.
   - If the chosen tracker has no settings file yet, run Sofia's store setup for
     it, then save a copy of `_bmad/custom/ticketing-store-config.toml` as its
     settings file.
   - Publish, then add `Decision: <date> tracker is <Jira|Linear> (<project or team key>)`
     to the epic's Notes. Use the same tracker for every later status change.
2. **Before building.** Before `bc-implementation` or a behavioural
   `bc-enhancement`, run `npm run verify:tickets -- <bc> --published`. If it fails,
   stop and offer step 1. Continue without tickets only if the PM says so, and
   record that in the bounded context's `decisions.md`.
3. **Build starts.** Ask whether to move the bounded context's stories to In Progress.
4. **Implemented.** When the bounded context reaches `IMPLEMENTED`, name the BDD
   sign-off record and ask whether to move the stories it fully covers to In Review.
5. **Verified.** When `bc-review full` passes and the bounded context reaches
   `VERIFIED`, ask whether QA has checked staging. If yes, ask whether to mark the
   covered stories Done. If not, keep them in In Review and say they wait for QA.
6. **Changed.** After a `bc-enhancement`, update the affected stories from
   `bdd-scenarios.md`, reopen any Done story whose scenarios changed, and run
   `npm run verify:tickets -- <bc> --published` before reporting the change complete.
