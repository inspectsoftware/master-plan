---
name: master-plan
description: Turn a prompt, vague or detailed, into a researched, technically exact Master Plan, presented for the user's confirmation before any work starts. Use for /master-plan or a master plan request. Offer it, in one line before writing code, when the user asks to build a new feature, app, project, idea, UI, page, or screen.
---

The user's prompt is the **seed**: the text after `/master-plan`, or the request in the conversation. Your job is to grow it into the **Master Plan**: the prompt rewritten so that an agent reading only the Master Plan understands the task completely and builds it right the first time. Depth beats brevity. There is no length limit; every section earns its length with technical substance, never padding.

The Master Plan is grounded: every claim in it comes from the user's reference material, the inspected project, a cited primary source, or a decision the user made. Nothing rides on memory or guesswork.

Work the steps in order. Implementation starts only after the user confirms the Master Plan.

## 1. Read the references

**References** are everything the user supplied beside the seed: images (mockups, screenshots, sketches, diagrams), files (PDFs, docs, specs, data samples, code), and links. Read every one in full; fetch every link. Number them R1, R2, ... in the order given.

Turn each reference into concrete, citable facts:

- **Images**: layout and hierarchy, every component, visible text and copy, colors (hex values where readable), typography, spacing, iconography, and every state shown. Then list what the image leaves out (hover, focus, loading, empty, error, other viewports): those gaps feed the Edge Cases section and the grill.
- **Files and links**: the requirements, constraints, data shapes, and decisions they contain.

A reference the user names without supplying ("like Linear's inbox") is researched in step 3. A reference you cannot open is reported to the user, never guessed at. Where a reference conflicts with the seed, another reference, or the codebase, the conflict becomes a grill question.

Done when every reference is either cited by the facts it contributed or noted as not relevant, with the reason. No references makes this step a one-line note: none supplied.

## 2. Inspect the project

If the working directory holds code or project files, read them before assuming anything about the project. Cover:

- Manifests and lockfiles (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, ...) for the real stack and pinned versions.
- Config: build, lint, CI, Docker, env examples, deploy files.
- Entry points, module layout, the code the seed touches, and its tests.
- `README`, `CLAUDE.md` / `AGENTS.md`, ADRs, glossary, `git log` for recent direction.

For a broad codebase, dispatch Explore subagents in parallel, one per area.

Done when every statement the Master Plan makes about the existing project cites a `path:line` or command output, and you can name the project's conventions (style, patterns, test approach) the plan must follow. An empty directory makes this step a one-line note: greenfield.

## 3. Research

List every technology, library, API, protocol, platform, and domain constraint the seed and references touch, plus every reference named but not supplied, then research each against **primary sources**: official docs, release notes, changelogs, specs, source code. Add **field knowledge**, what practitioners learned the hard way: GitHub issues, migration guides, postmortems, known bugs, performance and limits data. Use the `firecrawl:read-docs` skill for library docs when it is installed, web search and fetch for the rest; send independent topics to parallel subagents.

Check current versions as of today: model memory lags releases, renames, deprecations, and changed defaults.

Done when every technical claim in the Master Plan carries a source link or a `path:line`, every version is checked, and you have collected the gotchas that would bite this specific task.

## 4. Grill for missing decisions

Separate what you found from what only the user can decide: scope, target users, platforms, scale, budget, hosting, deadlines, existing accounts or infrastructure, quality bar, conflicts between references, and edge-case behavior that is a product choice (what a sync conflict keeps, what happens at a quota). Facts are yours to find; decisions are theirs.

When any decision is open and the seed plus steps 1–3 cannot settle it, invoke the `grilling` skill (what `/grill-me` runs) and work its rounds until its frontier is empty. Without `grilling` installed, run the rounds yourself: ask every question you can ask now in one numbered batch, each with your recommended answer, wait for the answers, then ask the questions they unblock. Research new facts the answers open up before moving on.

Done when no decision is silently assumed: each is answered by the user, or listed in the Master Plan's Assumptions section with your recommended default.

## 5. Write the Master Plan

Use this structure. Drop a section only when it truly has no content for this task (a pure bug fix has no Tech Stack section).

```markdown
# Master Plan: <name>

## Objective
What gets built or changed, for whom, and the observable outcome that marks it done.

## References
R1, R2, ...: each reference, what it contributed, and where the plan uses it. Requirements drawn from a reference cite it.

## Context
Current state from step 2 (with path:line), constraints, conventions to follow. Greenfield says so.

## Requirements
Functional: numbered, each testable.
Non-functional: performance, security, accessibility, scale, offline, compliance, with numbers wherever a number exists.

## Edge Cases
Per requirement: each edge case, the expected behavior, and the test that proves it. A requirement with none says "none" and why.

## Tech Stack
Table: layer | choice | pinned version | the requirement it serves. Then the Stack Verdict (below).

## Architecture
Components and their responsibilities, data model, data flow, interfaces and API contracts, state, error handling. A diagram where the shape is non-trivial.

## Implementation Phases
Ordered phases. Each phase: concrete steps, files or modules touched, and a checkable completion criterion.

## Pitfalls
Field-knowledge gotchas for this exact stack and task, each with its source and the countermeasure.

## Verification
How each requirement and edge case is proven: tests by level, commands, manual checks, acceptance criteria.

## Risks
Risk, likelihood, impact, mitigation.

## Out of Scope

## Assumptions
Every decision not confirmed by the user, with the default taken.

## Sources
Every link cited above.
```

### Stack Verdict

When the Master Plan contains a tech stack, justify it with merciless accuracy: the stack must be shown to be the best fit for this project, choice by choice. For each choice:

1. **Fit**: the specific requirements it satisfies, and how (feature, benchmark, ecosystem fact), with sources.
2. **Rivals**: the serious alternatives, each with the concrete disqualifier for this project. "More popular" and "modern" are no disqualifier; "no SSR streaming, which requirement 4 needs" is.
3. **Cost**: the chosen tool's real weaknesses for this project and why they are acceptable here.
4. **Existing stack**: when the project already uses a tool for this layer, keeping it is the baseline; a switch must name the requirement the current tool fails and the migration cost.

If a choice is a close call, state the trade-off and the deciding factor plainly. A justification that would hold for any project is a failed justification: rewrite it until it names this project's requirements.

### Edge case sweep

Sweep every requirement against each class below and record every case that applies:

- **Input**: empty, missing, invalid, duplicate, malicious, boundary values (zero, one, max, over max), very long text.
- **First run and empty state**: no data yet, no account yet, nothing configured.
- **Time and order**: slow network, loading, timeouts, retries, double submit, out-of-order events, concurrent edits, timezones and DST.
- **Failure**: network down, server error, third-party outage, partial failure, offline, quota or rate limit reached.
- **Access**: signed out, session expired, insufficient permissions, another user's data.
- **Presentation**: every viewport and orientation, long or translated text, RTL, keyboard and screen reader, reduced motion, dark mode.
- **Data lifecycle**: existing data under a new schema, deletion, very large datasets, import and export.

Behavior the user has not decided goes into Assumptions with your recommended default.

Done when every section is filled from steps 1–4, every reference is cited or noted, every requirement has its edge cases or an explicit "none", every phase has a completion criterion, and every stack choice survives its Stack Verdict.

## 6. Present for confirmation

Present the full Master Plan in your reply, then ask the user to confirm it or name changes. Revise and re-present until they confirm. On confirmation, save it as `MASTER-PLAN.md` in the project root (or the working directory) so later sessions can execute from it.
