# How master-plan works

This document explains every part of [`SKILL.md`](../SKILL.md): what each step makes Claude do, and why it is written the way it is. Read it before you customize the skill, so you know which load-bearing parts you're changing.

## The core idea: a grounded plan

The skill rests on one rule, stated near the top of `SKILL.md`:

> every claim in it comes from the user's reference material, the inspected project, a cited primary source, or a decision the user made.

Everything else follows from that. A plan built from those four sources can be checked: you can open the reference, open the file, follow the link, or remember what you decided. A plan built from model memory can't, and memory is where the expensive mistakes come from: renamed APIs, changed defaults, deprecated packages, and assumptions about a codebase the model never read.

The skill calls the user's prompt the **seed** and the output the **Master Plan**. The seed can be anything from "a recipe app" to three pages of requirements. The skill treats both the same way: grow the seed until an agent reading only the Master Plan could build the thing correctly the first time.

## Why steps have completion criteria

Each of the six steps ends with a "Done when …" line. That is deliberate.

Agents tend toward **premature completion**: once later steps are visible, attention slides toward finishing, and the current step gets closed on a vague feeling of "understanding reached". A checkable criterion pushes back. "Every statement about the existing project cites a `path:line`" is binary: either every statement has a citation or it doesn't. Claude can verify it, and so can you.

The criteria are also *demanding* on purpose. "Every technical claim carries a source" forces far more research than "research the stack" would, because the agent can't stop until the last claim is covered.

## Step 1: Read the references

**What happens:** Claude reads everything you supplied beside the prompt (images, PDFs, docs, specs, data samples, code, links) and numbers them R1, R2, … so the plan can cite them.

Images get the most care, because they carry the most implicit requirements. A mockup is turned into concrete facts: layout and hierarchy, every component, visible text, colors (hex values where readable), typography, spacing, icons, and every state shown. Then Claude lists what the image *doesn't* show: hover, focus, loading, empty, error, other screen sizes. A mockup almost always shows the happy path on one screen size. Those gaps go straight into the Edge Cases section and the grill.

A reference you only name ("like Linear's inbox") is researched in step 3. A file Claude can't open is reported to you instead of guessed at. If a reference conflicts with your prompt, another reference, or the codebase, the conflict becomes a question for you.

**Why:** your attachments are the most direct statement of what you want, and they're easy to skim past. Without this step, a pasted mockup might get a glance; with it, every element becomes a cited requirement you can trace.

**Done when:** every reference is cited by the facts it contributed, or noted as not relevant with a reason.

## Step 2: Inspect the project

**What happens:** if the working directory has code, Claude reads it before assuming anything. That covers manifests and lockfiles (the real stack and pinned versions), build, lint, CI and deploy config, entry points, the code the task touches and its tests, and the project's own docs: `README`, `CLAUDE.md`/`AGENTS.md`, ADRs, a glossary, and recent `git log`.

**Why:** an agent that proposes a new state library next to the one already installed, or writes Jest tests in a Vitest project, has skipped this step. The lockfile is the truth about versions. `package.json` ranges are not. Recent commits show where the project is heading, which README files rarely do.

**Large codebases:** Claude sends Explore subagents in parallel, one per area. That keeps the main context for planning instead of filling it with file dumps.

**Greenfield:** an empty directory makes this step a one-line note, and the plan's Context section says "greenfield".

## Step 3: Research

**What happens:** Claude lists every technology, library, API, protocol, platform and domain constraint in the task and its references, plus any reference you named but didn't attach, and researches each against two kinds of source:

- **Primary sources:** official docs, release notes, changelogs, specs, source code. These say what the tool *claims* to do.
- **Field knowledge:** GitHub issues, migration guides, postmortems, known bugs, measured limits. These say what happens when people actually use it: the memory leak in version 4.2, the rate limit the docs bury, the SSR edge case that only shows up in production.

The original prompt for this skill asked for "technical/real-experience knowledge". Field knowledge is the "real-experience" half, and it ends up in the plan's **Pitfalls** section with a source and a countermeasure for each entry.

**Versions are checked, not remembered.** A model's training data always lags the ecosystem. The skill makes Claude look up current versions instead of writing down the ones it remembers.

**Parallelism:** independent topics, like a database driver and a charting library, go to parallel subagents, so research time grows with the deepest topic rather than the sum of all of them.

## Step 4: Grill for missing decisions

**What happens:** Claude separates **facts**, which it can find, from **decisions**, which only you can make: scope, target users, platforms, scale, budget, hosting, deadlines, existing infrastructure, quality bar.

If any decision is still open after steps 1 to 3, Claude runs the [`grilling`](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) skill. `grilling` maps decisions as a tree and asks them in rounds: everything answerable right now goes in one numbered batch, each question with a recommended answer, and the questions that depend on those answers wait for the next round. Without `grilling` installed, Claude runs a simplified version of the same rounds itself.

**Why ask in rounds:** asking one question at a time is slow. Asking everything at once forces you to answer questions whose shape depends on earlier answers. A batch of the current frontier with recommendations lets you answer a whole round with "yes to all except Q3".

**Why the grill is conditional:** a detailed seed in a well-documented repo may leave nothing to decide. Grilling anyway would waste your time.

**Why `grilling` and not `/grill-me`:** `grill-me` is a user-only skill (`disable-model-invocation: true`), so no other skill can call it. It does nothing but call `grilling`, so the behaviour is identical.

**Done when:** no decision is silently assumed. Each one is answered by you, or listed in the plan's **Assumptions** section with Claude's recommended default, so you can see and overturn it during review.

## Step 5: Write the Master Plan

The template is fixed, so every Master Plan reads the same way and you know where to look:

| Section | What it holds | Why it's there |
|---|---|---|
| Objective | What, for whom, and the observable outcome that means done | A plan with no finish line drifts |
| References | R1, R2, …: what each contributed and where it's used | Makes your attachments traceable into requirements |
| Context | Current state with `path:line`, constraints, conventions | Ties the plan to the real codebase |
| Requirements | Numbered, testable functional requirements; non-functional ones with numbers | "Fast" can't be tested; "p95 < 200 ms" can. Stack choices point back to these numbers |
| Edge Cases | Per requirement: each case, expected behavior, the test that proves it | Happy-path-only plans produce happy-path-only code |
| Tech Stack | Layer, choice, pinned version, the requirement it serves | Every choice traces to a requirement |
| Architecture | Components, data model, data flow, contracts, state, error handling, a diagram when the shape is non-trivial | The part implementers get wrong when it's left implicit |
| Implementation Phases | Ordered steps, files touched, a completion criterion per phase | Each phase can be run and verified on its own, even in a fresh session |
| Pitfalls | Sourced field-knowledge gotchas with countermeasures | Carries the "real-experience" research into execution |
| Verification | Tests by level, commands, manual checks, acceptance criteria | Says how "done" is proven, not just declared |
| Risks | Likelihood, impact, mitigation | Lets you weigh the plan before committing to it |
| Out of Scope | What the plan deliberately excludes | Prevents scope creep during implementation |
| Assumptions | Every unconfirmed decision with its default | The grill's leftovers, made visible |
| Sources | Every link cited | Makes the grounding auditable |

Sections are dropped only when they genuinely don't apply. A bug fix has no Tech Stack section, for example.

### The edge case sweep

Edge cases are where plans usually go thin. A requirement like "users can upload a profile photo" reads as done until someone uploads a 40 MB HEIC on a flaky connection with an expired session. The sweep makes Claude check every requirement against a fixed list of classes:

- **Input:** empty, missing, invalid, duplicate, malicious, boundary values, very long text.
- **First run and empty state:** no data, no account, nothing configured.
- **Time and order:** slow network, loading, timeouts, retries, double submit, out-of-order events, concurrent edits, timezones and DST.
- **Failure:** network down, server error, third-party outage, partial failure, offline, quota or rate limit reached.
- **Access:** signed out, expired session, insufficient permissions, another user's data.
- **Presentation:** every viewport and orientation, long or translated text, RTL, keyboard and screen reader, reduced motion, dark mode.
- **Data lifecycle:** existing data under a new schema, deletion, very large datasets, import and export.

Each case that applies gets an expected behavior and a test, and the Verification section has to cover them. A requirement with no edge cases has to say "none" and why, so a skipped requirement stands out. When the right behavior is a product choice rather than a fact, it's asked in the grill or recorded under Assumptions.

The list is fixed on purpose. Asking an agent to "consider edge cases" gets you the two or three it thinks of first. A checklist gets coverage.

### The Stack Verdict

The original request asked that the stack choice be explained "with merciless accuracy, so the tech stack is the absolute perfect fit". The Stack Verdict is how the skill delivers that without false certainty. No stack is perfect in the abstract, but each choice can be shown to be the best fit for *these* requirements, and that claim can be checked.

Each choice passes four tests:

1. **Fit:** the specific requirements it meets and how (a feature, a benchmark, an ecosystem fact), with sources.
2. **Rivals:** the serious alternatives, each with a concrete disqualifier. "More popular" and "modern" are explicitly not disqualifiers; "no SSR streaming, which requirement 4 needs" is.
3. **Cost:** the chosen tool's real weaknesses for this project and why they're acceptable. A verdict that lists no costs is hiding them.
4. **Existing stack:** if the project already uses a tool for this layer, keeping it is the baseline. Switching must name the requirement the current tool fails *and* the migration cost.

The closing rule does most of the work: **a justification that would hold for any project has failed.** "React has a huge ecosystem" applies to every project, so it says nothing about this one. "React, because requirement 7 needs the `react-pdf` renderer and the team's existing component library is React" names this project, so it passes.

Close calls are stated as close calls, with the trade-off and the deciding factor spelled out. Forcing fake certainty would undermine the rest of the verdict.

## Step 6: Present for confirmation

Claude presents the full plan in chat, not a summary, and asks you to confirm or name changes. It revises and presents it again until you approve. Only then does it save `MASTER-PLAN.md` to the project root.

**Why save only after approval:** a saved file looks authoritative. Writing it before you agree would put an unreviewed plan where later sessions might treat it as decided.

**Why a file at all:** implementation often runs better in a fresh session that reads only the plan, without the research transcript. The file is that hand-off.

## How Claude finds the skill

The skill's `description` frontmatter is always in Claude's context. It's what decides when the skill fires:

```
Use for /master-plan or a master plan request. Offer it, in one line before
writing code, when the user asks to build a new feature, app, project, idea,
UI, page, or screen.
```

That gives three triggers:

- `/master-plan …` runs it directly.
- Asking for "a master plan" runs it.
- Asking to build something new makes Claude *offer* it in one line, which you can accept or ignore.

The offer is an offer on purpose. Running a full research pass on every "add a button" request would be slow and annoying. Offering lets you decide when the task is big enough to need it.
