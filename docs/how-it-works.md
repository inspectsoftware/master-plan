# How master-plan works

This document explains every part of [`SKILL.md`](../skills/master-plan/SKILL.md): what each step makes the agent do, and why it is written the way it is. Read it before you customize the skill, so you know which load-bearing parts you're changing.

## The core idea: a grounded plan

The skill rests on one rule, stated near the top of `SKILL.md`:

> every claim in it comes from the user's reference material, the inspected project, a cited primary source, or a decision the user made.

Everything else follows from that. A plan built from those four sources can be checked: you can open the reference, open the file, follow the link, or remember what you decided. A plan built from model memory can't, and memory is where the expensive mistakes come from: renamed APIs, changed defaults, deprecated packages, and assumptions about a codebase the model never read.

The skill calls the user's prompt the **seed** and the output the **Master Plan**. The seed can be anything from "a recipe app" to three pages of requirements. The skill treats both the same way: grow the seed until an agent reading only the Master Plan could build the thing correctly the first time.

## Why steps have completion criteria

Each of the six steps ends with a "Done when …" line. That is deliberate.

Agents tend toward **premature completion**: once later steps are visible, attention slides toward finishing, and the current step gets closed on a vague feeling of "understanding reached". A checkable criterion pushes back. "Every statement about the existing project cites a `path:line`" is binary: either every statement has a citation or it doesn't. The agent can verify it, and so can you.

The criteria are also *demanding* on purpose. "Every technical claim carries a source" forces far more research than "research the stack" would, because the agent can't stop until the last claim is covered.

## Step 1: Read the references

**What happens:** The agent reads everything you supplied beside the prompt (images, PDFs, docs, specs, data samples, code, links) and numbers them R1, R2, … so the plan can cite them.

Images get the most care, because they carry the most implicit requirements. A mockup is turned into concrete facts: layout and hierarchy, every component, visible text, colors (hex values where readable), typography, spacing, icons, and every state shown. Then the agent lists what the image *doesn't* show: hover, focus, loading, empty, error, other screen sizes. A mockup almost always shows the happy path on one screen size. Those gaps go straight into the Edge Cases section and the grill.

A reference you only name ("like Linear's inbox") is researched in step 3. A file the agent can't open is reported to you instead of guessed at. If a reference conflicts with your prompt, another reference, or the codebase, the conflict becomes a question for you.

**Why:** your attachments are the most direct statement of what you want, and they're easy to skim past. Without this step, a pasted mockup might get a glance; with it, every element becomes a cited requirement you can trace.

**Done when:** every reference is cited by the facts it contributed, or noted as not relevant with a reason.

## Step 2: Inspect the project

**What happens:** if the working directory has code, the agent reads it before assuming anything. That covers manifests and lockfiles (the real stack and pinned versions), build, lint, CI and deploy config, entry points, the code the task touches and its tests, and the project's own docs: `README`, `CLAUDE.md`/`AGENTS.md`, ADRs, a glossary, and recent `git log`.

**Why:** an agent that proposes a new state library next to the one already installed, or writes Jest tests in a Vitest project, has skipped this step. The lockfile is the truth about versions. `package.json` ranges are not. Recent commits show where the project is heading, which README files rarely do.

**Large codebases:** agents with subagents send read-only ones in parallel, one per area. That keeps the main context for planning instead of filling it with file dumps. Agents without subagents work through the areas one at a time.

**Greenfield:** an empty directory makes this step a one-line note, and the plan's Context section says "greenfield".

## Step 3: Research

**What happens:** The agent lists every technology, library, API, protocol, platform and domain constraint in the task and its references, plus any reference you named but didn't attach, and researches each against two kinds of source:

- **Primary sources:** official docs, release notes, changelogs, specs, source code. These say what the tool *claims* to do.
- **Field knowledge:** GitHub issues, migration guides, postmortems, known bugs, measured limits. These say what happens when people actually use it: the memory leak in version 4.2, the rate limit the docs bury, the SSR edge case that only shows up in production.

The original prompt for this skill asked for "technical/real-experience knowledge". Field knowledge is the "real-experience" half, and it ends up in the plan's **Pitfalls** section with a source and a countermeasure for each entry.

**Versions are checked, not remembered.** A model's training data always lags the ecosystem. The skill makes the agent look up current versions instead of writing down the ones it remembers.

**Parallelism:** independent topics, like a database driver and a charting library, go to parallel subagents where the agent has them, so research time grows with the deepest topic rather than the sum of all of them.

**No web access:** some agents can't search the web (Cline, for example, can only fetch a page it's given). The skill doesn't stall or fall back on memory silently. Each claim it couldn't check is marked `UNVERIFIED (no web access)` and listed in the plan's **Unverified** section, at the very top, so you know exactly what to check before building. When one web tool runs out of credits mid-run, the agent switches to another before marking anything.

## Step 4: Grill the user

**What happens:** the agent separates **facts**, which it can find, from **decisions**, which only you can make: scope, target users, platforms, scale, budget, hosting, deadlines, existing infrastructure, quality bar, conflicts between references, and edge-case behavior that is a product choice. Then it asks you the decisions, in rounds.

**Every run asks at least one round.** Even when the prompt and the research seem to settle everything, the agent confirms the riskiest assumptions and the biggest stack choices with you. An agent that decides everything alone is exactly the failure this skill exists to prevent; one round of confirmation is cheap insurance.

**Rounds:** each round asks every decision whose prerequisites are already settled; the answers unblock the next round. Asking one question at a time is slow, and asking everything at once forces you to answer questions whose shape depends on earlier answers. If the [`grilling`](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) skill is installed, the agent uses its design-tree method to build the rounds.

### Question cards

Questions go through the agent's built-in question tool: the clickable card Claude Code shows with `AskUserQuestion`, and its equivalents (`request_user_input` in Codex, `ask_user` in Gemini CLI, `askQuestions` in VS Code, `question` in OpenCode, `AskUser` in Factory, and others; see [agents.md](agents.md)). Every tool has different limits, so the skill writes questions to fit all of them:

| Rule | Why |
|---|---|
| One sentence, at most 200 characters, ending in "?" | VS Code's limit; Gemini and Kimi expect a question mark |
| A unique header of at most 12 characters | The tightest limit (Claude Code, Codex, Kimi); VS Code keys answers by header |
| 2–3 options, single-select, labels of 1–5 words | Codex allows only 2–3 options; several tools have no multi-select |
| Recommended option first, labelled "(Recommended)" | The convention in Codex and OpenCode, and it lets you accept with one click |
| Descriptions optional, never essential | Cline, Roo, Amp and Factory show plain options without descriptions |
| No "Other" option | Every tool adds free-text entry itself |
| As many questions per call as the tool allows (3 if unknown); one call per question when the tool takes one | Limits range from 1 (Cline, Roo, Amp) to 4 (Claude Code, Gemini, Kimi) |

**Fallback:** when there's no question tool (Kiro, Goose, Codex outside Plan mode, headless runs, some Grok models), or the tool errors, or it returns a skipped or canned answer (VS Code Autopilot replies "user not available"), the agent asks numbered plain-text questions, each with a recommended answer you can accept with "yes". It never writes a lettered multiple-choice menu, which Codex's own instructions forbid. A skipped or canned answer is never treated as consent: that decision goes under Assumptions.

**Only the main agent asks.** Claude Code, Codex, VS Code, Factory and Devin don't give subagents a question tool, so subagents only research.

**Done when:** no decision is silently assumed. Each one is answered by you, or listed in the plan's **Assumptions** section with the agent's recommended default, so you can see and overturn it during review.

## Step 5: Write the Master Plan

The template is fixed, so every Master Plan reads the same way and you know where to look:

| Section | What it holds | Why it's there |
|---|---|---|
| Unverified | Claims the agent couldn't check without web access, and what would verify them | Puts the weak spots first, where you can't miss them |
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

Edge cases are where plans usually go thin. A requirement like "users can upload a profile photo" reads as done until someone uploads a 40 MB HEIC on a flaky connection with an expired session. The sweep makes the agent check every requirement against a fixed list of classes:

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

The agent presents the full plan in chat, not a summary, then asks one question card: **Confirm (Recommended)** or **Request changes**. On a change request, it revises, presents the whole plan again, and asks again. Only an explicit confirmation counts; then it saves the plan to `master-plans/YYYY-MM-DD-<slug>.md`. In a headless run with no way to ask, it presents the plan and stops without saving.

**Why save only after approval:** a saved file looks authoritative. Writing it before you agree would put an unreviewed plan where later sessions might treat it as decided.

**Why a file at all:** implementation often runs better in a fresh session that reads only the plan, without the research transcript. The file is that hand-off.

**Why one file per plan:** a single fixed `MASTER-PLAN.md` collides with the next plan: the agent has to stop and ask whether to overwrite, move or rename the old one. A dated file per plan never collides (a same-day duplicate gets `-2`), earlier plans stay intact as a decision log, and step 2 reads the ones that touch the new task so plans build on each other instead of contradicting each other.

## How the agent finds the skill

The skill's `description` frontmatter is what decides when the skill fires. Most agents keep it in context in every session:

```
Use when the user invokes master-plan by name or asks for a master plan.
Offer it, in one line before writing code, when the user asks to build a new
feature, app, project, idea, UI, page, or screen.
```

That gives three triggers:

- Invoking it by name runs it directly. The syntax depends on the agent: `/master-plan` (Claude Code, Copilot, Grok Build, Devin, Kiro, Cline, Factory, Junie), `$master-plan` (Codex), `@master-plan` (OpenCode), `/skill:master-plan` (Kimi), or "use the master-plan skill" (Gemini CLI, Goose).
- Asking for "a master plan" runs it.
- Asking to build something new makes the agent *offer* it in one line, which you can accept or ignore.

The offer is an offer on purpose. Running a full research pass on every "add a button" request would be slow and annoying. Offering lets you decide when the task is big enough to need it.

Codex 0.176+ is the exception: it shows the model skill names without descriptions, so offers depend on the name alone. That's one reason the skill keeps the plain, descriptive name `master-plan`.

## Why it works on every agent

The skill is written against the [Agent Skills spec](https://agentskills.io/specification), not against one agent:

- **Spec-only frontmatter.** `name`, `description`, `license` and `compatibility`. Claude.ai and the spec's validator reject any other field, and other agents ignore what they don't know.
- **Tools named by what they do.** "Your question tool", "your web search and fetch tools", "subagents if your agent has them", with real tool names only as examples.
- **A fallback for every capability.** No question tool: numbered questions. No web: the Unverified section. No subagents: one area at a time. Headless: present and stop.
- **One folder per skill.** `skills/master-plan/SKILL.md`, so the folder name always matches `name`, which the spec and strict validators require.
