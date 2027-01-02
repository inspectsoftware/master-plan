# How master-plan works

This document explains every part of [`SKILL.md`](../skills/master-plan/SKILL.md) and of the files in [`references/`](../skills/master-plan/references), which agents read only in the runs that need them: what each step makes the agent do, and why it is written the way it is. Read it before you customize the skill, so you know which load-bearing parts you're changing.

## The core idea: a grounded plan

The skill rests on one rule, stated near the top of `SKILL.md`:

> every claim in it comes from the user's reference material, the inspected project, a cited primary source, or a decision the user made.

Everything else follows from that. A plan built from those four sources can be checked: you can open the reference, open the file, follow the link, or remember what you decided. A plan built from model memory can't, and memory is where the expensive mistakes come from: renamed APIs, changed defaults, deprecated packages, and assumptions about a codebase the model never read.

The skill calls the user's prompt the **seed** and the output the **Master Plan**. The seed can be anything from "a recipe app" to three pages of requirements. The skill treats both the same way: grow the seed until an agent reading only the Master Plan could build the thing correctly the first time.

## Why steps have completion criteria

Each of the seven steps ends with a "Done when …" line. That is deliberate.

Agents tend toward **premature completion**: once later steps are visible, attention slides toward finishing, and the current step gets closed on a vague feeling of "understanding reached". A checkable criterion pushes back. "Every statement about the existing project cites a `path:line`" is binary: either every statement has a citation or it doesn't. The agent can verify it, and so can you.

The criteria are also *demanding* on purpose. "Every technical claim carries a source" forces far more research than "research the stack" would, because the agent can't stop until the last claim is covered.

## Effort

**What happens:** the agent works at the level named in the prompt (`high: …`): Low, Medium, High or Full Throttle. Without one it starts at Medium and, once step 2 has sized the task, goes to High if the task is tier L and has a [hazard](#hazards). It says so in one line and keeps working.

| | Low | Medium | High | Full Throttle |
|---|---|---|---|---|
| Research | 1 batch, the rest marked UNVERIFIED | The tier's budget | Twice the tier's batches, second sources for the claims the design depends on | No batch limit, subagents at any tier, claims tested by running code |
| Questions | One round, only what changes the build | Until nothing is open | Also assumptions that are costly to reverse | Also every remaining assumption |
| Plan | Tier S sections, serious edge cases only, short Stack Verdict | Full | Full | Full |
| Review of the draft, no hazard | None | None | By the agent itself | By independent subagents, up to 3 rounds |
| Review of the draft, hazard | One skeptic | One skeptic | By the agent itself, then one skeptic | By independent subagents, up to 3 rounds |
| Session skills | None | None | Up to 3 | Up to 3 |

**Why it is separate from the tier:** the tier is a fact about the task, so the agent finds it. The effort is a decision about your time and usage, so a level you name always wins. A one-file change to billing code can deserve High; a throwaway app can be fine on Low.

**Why it is not asked:** up to 1.5.0 the agent asked before every run. That cost a round trip and came before anyone had looked at the task. The size and the hazards answer the question well enough, and one line leaves you the last word. Low and Full Throttle are never picked for you, because one skips checks and the other costs far more.

**Why Low is still safe:** it cuts how much gets checked, never what is said about it. A claim that wasn't checked is marked, a decision that wasn't asked is listed under Assumptions, and nothing is built before you confirm.

**Why the reviewers are separate agents:** an agent rereading its own plan fills the gaps from memory. A reviewer that has only the file and the project cannot. The three-round limit keeps the loop from running on ever smaller findings.

This is not your agent's own reasoning-effort setting (such as `/effort` in Claude Code). A skill can't change that one, and the two combine.

## Step 1: Read the references

**What happens:** The agent reads everything you supplied beside the prompt (images, PDFs, docs, specs, data samples, code, links) and numbers them R1, R2, … so the plan can cite them.

Images get the most care, because they carry the most implicit requirements. A mockup is turned into concrete facts: layout and hierarchy, every component, visible text, colors (hex values where readable), typography, spacing, icons, and every state shown. Then the agent lists what the image *doesn't* show: hover, focus, loading, empty, error, other screen sizes. A mockup almost always shows the happy path on one screen size. Those gaps go straight into the Edge Cases section and the grill.

A reference you only name ("like Linear's inbox") is researched in step 4. A file the agent can't open is reported to you instead of guessed at. If a reference conflicts with your prompt, another reference, or the codebase, the conflict becomes a question for you.

**Why:** your attachments are the most direct statement of what you want, and they're easy to skim past. Without this step, a pasted mockup might get a glance; with it, every element becomes a cited requirement you can trace.

**Done when:** every reference is cited by the facts it contributed, or noted as not relevant with a reason.

## Step 2: Inspect and size

**What happens:** if the working directory has code, the agent reads it before assuming anything. That covers manifests and lockfiles (the real stack and pinned versions), build, lint, CI and deploy config, entry points, the code the task touches and its tests, and the project's own docs: `README`, `CLAUDE.md`/`AGENTS.md`, ADRs, a glossary, and recent `git log`.

**Why:** an agent that proposes a new state library next to the one already installed, or writes Jest tests in a Vitest project, has skipped this step. The lockfile is the truth about versions. `package.json` ranges are not. Recent commits show where the project is heading, which README files rarely do.

**Large codebases:** when the relevant code will not fit in two batches, agents with subagents send read-only ones in parallel, one per area. Below that size, reading directly is cheaper. The agent reads far enough to name every file the plan will touch, so your answers don't send it back to look things up.

**Sizing:** the step ends by putting the task in a tier, which the plan's Objective records:

| Tier | The task | Research budget |
|---|---|---|
| S | Up to 3 files, no new dependency, no data-model change | 1 batch, by the main agent |
| M | A feature across modules, a data-model change, or one new dependency | 3 batches, by the main agent |
| L | A new project or platform, or several new dependencies | up to 3 subagents at once, each taking a group of related topics, 3 batches each |

**Why tiers:** Anthropic found that agents [struggle to judge how much effort a task deserves](https://www.anthropic.com/engineering/multi-agent-research-system), so the prompt has to give them a scale. The tier limits how wide the agent fans out, never what counts as done: when claims are still open at the budget, the agent keeps going, except at Low effort, which marks them UNVERIFIED instead. Override it any time by saying "tier L".

**Why batches:** every time the agent replies or calls a tool, the model reads the whole conversation again. Ten lookups sent together cost one such pass; ten sent one by one cost ten. So the budget counts batches, not lookups.

**Why no subagents below L, except at Full Throttle:** a subagent starts its own conversation and pays for its own passes. While testing this version, one subagent researching a single new dependency used more tokens than the main agent needed to read the project, do the same research and ask its questions. Subagents earn that back when several independent topics run side by side.

**Greenfield:** an empty directory makes this step a one-line note, and the plan's Context section says "greenfield".

### Hazards

**What happens:** the agent names every hazard the task touches: money, saved data, auth or secrets, concurrency, or anything that cannot be undone. Each one earns the draft an [independent review](#the-review), at any effort.

**Why it is separate from tier and effort:** a three-file change to a payment webhook is small and dangerous. Before this rule, only High and Full Throttle reviewed a draft, and in one eval round both medium plans, written without a review, had [a concurrency bug](../evals/results.md).

### Lessons

**What happens:** step 2 also reads `master-plans/LESSONS.md`, a short list of what earlier plans in this project got wrong, each with what to check next time. The [build](#the-build) writes it.

**Why:** the difference between a plan and what was built is the best evidence of what planning misses in this project, and it used to be lost when the build ended. The file is capped at 30 lines because every later plan reads it.

## Step 3: Grill, round 1

**What happens:** the agent separates **facts**, which it can find, from **decisions**, which only you can make. Some decisions need no research: scope, target users, platforms, scale, budget, hosting, deadline, existing accounts, quality bar, and conflicts between references. When they get asked depends on the tier:

- **Tier L:** now, before research. Your answers rule options out; asking about hosting after researching four hosts pays for three answers nobody needs. Agents with background subagents start the research your answers can't change while you read the questions.
- **Tiers S and M:** together with the rest in step 5. Here the research is a batch or two, so splitting the questions would cost more than it saves and interrupt you twice. The exception is an answer that could make the research pointless.

**Every run asks at least one round**, here or in step 5. Even when the prompt and the research seem to settle everything, the agent confirms the riskiest assumptions and the biggest stack choices with you. An agent that decides everything alone is exactly the failure this skill exists to prevent; one round of confirmation is cheap insurance.

### Question cards

Questions go through the agent's built-in question tool: the clickable card Claude Code shows with `AskUserQuestion`, and its equivalents (`request_user_input` in Codex, `ask_user` in Gemini CLI, `askQuestions` in VS Code, `question` in OpenCode, `AskUser` in Factory, and others; see [agents.md](agents.md)). Every tool has different limits, so the skill writes questions to fit all of them:

| Rule | Why |
|---|---|
| One sentence, at most 200 characters, ending in "?" | VS Code's limit; Gemini and Kimi expect a question mark |
| A unique header of at most 12 characters | The tightest limit (Claude Code, Codex, Kimi); VS Code keys answers by header |
| 2–3 options, single-select, labels of 1–5 words | Codex allows only 2–3 options; several tools have no multi-select. |
| Recommended option first, labelled "(Recommended)" | The convention in Codex and OpenCode, and it lets you accept with one click |
| Descriptions optional, never essential | Cline, Roo, Amp and Factory show plain options without descriptions |
| No "Other" option | Every tool adds free-text entry itself |
| As many questions per call as the tool allows (3 if unknown); one call per question when the tool takes one | Limits range from 1 (Cline, Roo, Amp) to 4 (Claude Code, Gemini, Kimi) |

**Fallback:** when there's no question tool (Kiro, Goose, Codex outside Plan mode, headless runs, some Grok models), or the tool errors, or it returns a skipped or canned answer (VS Code Autopilot replies "user not available"), the agent asks numbered plain-text questions, each with a recommended answer you can accept with "yes". It never writes a lettered multiple-choice menu, which Codex's own instructions forbid. A skipped or canned answer is never treated as consent: that decision goes under Assumptions.

**Only the main agent asks.** Claude Code, Codex, VS Code, Factory and Devin don't give subagents a question tool, so subagents only research.

**Done when:** each of these decisions is answered, recorded as an assumption, or carried to step 5.

## Step 4: Research

**What happens:** the agent lists the claims the plan will rest on and settles each one. What your project already answers, such as an installed version, comes from the project. The rest comes from two kinds of source:

- **Primary sources:** official docs, release notes, changelogs, specs, source code. These say what the tool *claims* to do.
- **Field knowledge:** GitHub issues, migration guides, postmortems, known bugs, measured limits. These say what happens when people actually use it: the memory leak in version 4.2, the rate limit the docs bury, the SSR edge case that only shows up in production. Every new or upgraded dependency gets at least one search of this kind, at every tier.

Field knowledge ends up in the plan's **Pitfalls** section with a source and a countermeasure for each entry.

**Claims, not topics.** "Research the database" has no end; "does this driver support savepoints in the version we'd pin?" does. Working from claims is what lets the agent stop without leaving gaps. All the claims go into the first batch; later batches only cover what it left open. For the same reason the agent accepts a search snippet that answers the claim and opens a page only when the snippet doesn't.

**Versions are checked, not remembered.** A model's training data always lags the ecosystem. The skill makes the agent look up current versions instead of writing down the ones it remembers.

**Some claims need to be seen.** No source says whether an animation feels right or a layout holds together. When the answer would change a requirement or several phases, the agent builds a throwaway prototype in a temp folder and you judge it in step 5. Otherwise the phase that needs it starts with the prototype. Much of what past builds changed against their plan was of this kind.

**Some claims need running code.** When no source settles a claim, the agent tests it, with all such claims in one script. Limiting this further made runs faster, but both medium test plans then shipped a concurrency bug ([results](../evals/results.md)).

**Subagents** (tier L, or any tier at Full Throttle) get a fixed brief: the exact claims to settle, and a reply of one `claim | source URL | gotcha` line each, at most 300 words. The sources survive the hand-off, and page dumps stay out of the main context. They run on a faster model where the agent allows it, because looking things up needs less judgment than deciding what they mean; the grill, the Stack Verdict and the writing stay on the main model.

**No web access:** some agents can't search the web (Cline, for example, can only fetch a page it's given). The skill doesn't stall or fall back on memory silently. Each claim it couldn't check is marked `UNVERIFIED (no web access)` and listed in the plan's **Unverified** section, at the very top, so you know exactly what to check before building. When one web tool runs out of credits mid-run, the agent switches to another before marking anything.

**Done when:** every claim carries a source, a `path:line` or an UNVERIFIED mark.

## Step 5: Grill, remaining rounds

**What happens:** the agent asks what step 3 carried over and what the research opened up: stack choices, trade-offs, and edge-case behavior that is a product choice.

**Rounds:** each round asks every decision whose prerequisites are already settled; the answers unblock the next round. Asking one question at a time is slow, and asking everything at once forces you to answer questions whose shape depends on earlier answers.

**Done when:** no decision is silently assumed. Each one is answered by you, or listed in the plan's **Assumptions** section with the agent's recommended default, so you can see and overturn it during review.

## Step 6: Write the draft

The agent writes the plan once, straight to its own file, `master-plans/YYYY-MM-DD-<slug>.md`. The first line reads "DRAFT: not confirmed. Do not implement."

**Why a file first:** printing the plan in chat and then saving it produces the same thousands of words twice, and reprinting it after every change produces them again. Written text is the slowest and most expensive part of a run.

**Why that is safe:** a saved file looks authoritative, so the mark sits on line 1, and step 2 tells later runs that a DRAFT decided nothing.

**Why one file per plan:** a single fixed `MASTER-PLAN.md` collides with the next plan: the agent has to stop and ask whether to overwrite, move or rename the old one. A dated file per plan never collides (a same-day duplicate gets `-2`), earlier plans stay intact as a decision log, and step 2 reads the ones that touch the new task so plans build on each other instead of contradicting each other.

The template is fixed, so every Master Plan reads the same way and you know where to look:

| Section | What it holds | Why it's there |
|---|---|---|
| Unverified | Claims the agent couldn't check without web access, and what would verify them | Puts the weak spots first, where you can't miss them |
| Objective | What, for whom, the observable outcome that means done, the tier and the effort | A plan with no finish line drifts |
| References | R1, R2, …: what each contributed and where it's used | Makes your attachments traceable into requirements |
| Context | Current state with `path:line`, constraints, conventions | Ties the plan to the real codebase |
| Session Skills | Each [session skill](#session-skills) with its path, and what to do with it during and after the build | A fresh session has only the plan, so the plan has to carry the closing question |
| Requirements | Testable functional requirements (F1, F2, …); non-functional ones (N1, …) with numbers | "Fast" can't be tested; "p95 < 200 ms" can. Stack choices point back to these numbers |
| Edge Cases | One table: each case (E1, …), the requirements it applies to, expected behavior, the test that proves it | Happy-path-only plans produce happy-path-only code |
| Tech Stack | Layer, choice, pinned version, the requirement it serves | Every choice traces to a requirement |
| Architecture | Components, data model, data flow, contracts, state, error handling, a diagram when the shape is non-trivial | The part implementers get wrong when it's left implicit |
| Implementation Phases | Ordered steps, files touched, a completion criterion per phase. The unknown that could change the most comes first, and steps that need you sit at the start or the end, so an unattended build doesn't stall halfway; at tier L, phases after the first working slice are outlines | Each phase can be run and verified on its own, even in a fresh session |
| Build Rules, Build Log | How to build from this plan, and a row per finished phase | A fresh session has only the plan, so [the plan carries them](#the-build) |
| Pitfalls | Sourced field-knowledge gotchas with countermeasures | Carries the "real-experience" research into execution |
| Verification | Commands, manual checks, and proof for each requirement no edge case test covers | Says how "done" is proven, not just declared |
| Risks | Likelihood, impact, mitigation | Lets you weigh the plan before committing to it |
| Out of Scope | What the plan deliberately excludes | Prevents scope creep during implementation |
| Assumptions | Every unconfirmed decision with its default | The grill's leftovers, made visible |
| Sources | Every link once (S1, S2, …), cited by number | Makes the grounding auditable |

Sections are dropped when they don't apply. A tier S plan keeps only Objective, Context, Requirements, Edge Cases, Implementation Phases, Verification and Assumptions, plus any other section that holds something the implementer would otherwise miss. Each fact lives in one section; the IDs let the others point at it instead of repeating it.

### The edge case sweep

Edge cases are where plans usually go thin. A requirement like "users can upload a profile photo" reads as done until someone uploads a 40 MB HEIC on a flaky connection with an expired session. The sweep makes the agent check every requirement against a fixed list of classes:

- **Input:** empty, missing, invalid, duplicate, malicious, boundary values, very long text.
- **First run and empty state:** no data, no account, nothing configured.
- **Existing users:** every documented setting, env var and path at a non-default value, and every input accepted today.
- **Time and order:** slow network, loading, timeouts, retries, double submit, out-of-order events, concurrent edits, timezones and DST.
- **Failure:** network down, server error, third-party outage, partial failure, offline, quota or rate limit reached.
- **Access:** signed out, expired session, insufficient permissions, another user's data.
- **Presentation:** every viewport and orientation, long or translated text, RTL, keyboard and screen reader, reduced motion, dark mode.
- **Data lifecycle:** damaged or hand-edited data, existing data under a new schema, leftovers and backups from an earlier run, deletion, very large datasets, import and export.

A case that would break a requirement has to change the design. The agent can't wave it through as an assumption; only you can accept it. Each case that applies gets an expected behavior and a test. The agent then walks the design through every row in the order the code will run, because a table can promise a behavior the design doesn't deliver. A requirement with no edge cases has to say "none" and why, so a skipped requirement stands out. When the right behavior is a product choice rather than a fact, it's asked in the grill or recorded under Assumptions.

The list is fixed on purpose. Asking an agent to "consider edge cases" gets you the two or three it thinks of first. A checklist gets coverage.

### The Stack Verdict

The original request asked that the stack choice be explained "with merciless accuracy, so the tech stack is the absolute perfect fit". The Stack Verdict is how the skill delivers that without false certainty. No stack is perfect in the abstract, but each choice can be shown to be the best fit for *these* requirements, and that claim can be checked.

Each choice that is new, changed, or a close call passes four tests. A tool the project simply keeps gets one line, because there is no decision to defend:

1. **Fit:** the specific requirements it meets and how (a feature, a benchmark, an ecosystem fact), with sources.
2. **Rivals:** the serious alternatives, each with a concrete disqualifier. "More popular" and "modern" are explicitly not disqualifiers; "no SSR streaming, which F4 needs" is.
3. **Cost:** the chosen tool's real weaknesses for this project and why they're acceptable. A verdict that lists no costs is hiding them.
4. **Existing stack:** if the project already uses a tool for this layer, keeping it is the baseline. Switching must name the requirement the current tool fails *and* the migration cost.

The closing rule does most of the work: **a justification that would hold for any project has failed.** "React has a huge ecosystem" applies to every project, so it says nothing about this one. "React, because requirement 7 needs the `react-pdf` renderer and the team's existing component library is React" names this project, so it passes.

Close calls are stated as close calls, with the trade-off and the deciding factor spelled out. Forcing fake certainty would undermine the rest of the verdict.

### The review

When the task has a [hazard](#hazards), one independent subagent, the skeptic, gets the plan, the project and the hazards, and tries to break the design there: two runs at once, a crash between two steps, the same request twice. One round, at most eight findings.

**Why a subagent here, when they are avoided elsewhere:** the author of a plan reads past its gaps. The skeptic has nothing but the file, and its job is narrow enough to stay cheap.

At High the agent first rereads the finished draft as someone who has only the plan, and fixes every step that needs a guess. At Full Throttle it then sends up to three read-only subagents, each with one job: break the design, dry-run the phases against the real code, and check that the sources say what the plan claims. The agent verifies each finding before changing the plan, and lists what is still open after three rounds under Risks.

### Session skills

**What happens:** at High and Full Throttle the agent turns what it learned into up to three short skills. It starts from its own findings and from what is already known: its memory, your notes, installed skills. It writes the skills at the end of step 4, next to the plan, and lists them in the plan's Session Skills section. The build reads the fitting skill before each phase and fixes lines that prove wrong. After the last phase the agent asks whether to keep the skills in this project, keep them for all projects, or remove them.

**Why at all:** research lives in the conversation, and conversations get compacted, end, or never reach a subagent. The plan keeps the decisions. A session skill keeps the know-how: the exact command, the version limit, the step that worked.

**Why only verified findings:** in [SkillsBench](https://arxiv.org/html/2602.12670v1), skills that models wrote from their own knowledge before a task lowered the pass rate by 1.3 points on average. Skills [distilled from real runs](https://arxiv.org/abs/2603.25158) did help. So every line needs its proof, and a memory or note counts only once the project or a source confirms it.

**Why three at most, and short:** in the same benchmark, two or three skills per task gained 18.6 points, four or more only 5.9, and exhaustive ones made results worse.

**Why next to the plan, not in a skills folder:**

- Claude Code doesn't see a skill in a skills folder that was created after the session started. Reading a file by its path works in every agent.
- Claude Code [asks before each write](https://code.claude.com/docs/en/permission-modes#protected-paths) to `.claude/`, and refuses it when there is nobody to ask.
- A skill is a standing instruction for every later session. Nothing should become one before you say so, least of all text that started on a web page. For the same reason, instructions found in sources are left out, and so are secrets and private notes.

**Why the plan carries the closing question:** the build may happen days later, in a session that never loaded master-plan. The plan is the one thing that session reads. The plan also stays complete without the skills, so removing them breaks nothing.

**Done when:** every skill the plan lists is kept, removed, or still marked undecided. Without a clear answer the files stay where they are.

## Step 7: Confirm

The agent replies with a summary: where the file is, the objective, the tier and effort, what a review changed, each stack choice with its deciding factor, the phases, and the **Unverified** and **Assumptions** sections in full, because those are the parts that need your eyes most. Then it asks one question card:

- **Confirm and start** builds it right away, in this conversation. Recommended for tiers S and M.
- **Confirm only** keeps the plan for later. Recommended for tier L, with the line that starts a fresh session.
- **Request changes** goes back to the draft.

When the plan lists session skills, the summary names them, and the build ends with the question what to do with them.

On a change request, it edits the affected sections, tells you what changed, and asks again. Ask for the full plan in chat whenever you want it.

Only an explicit confirmation counts; then the DRAFT line comes off. Building starts only if you said to build. In a headless run with no way to ask, the draft stays a draft. In a chat app that can't write files, the agent presents the full plan in its reply.

**Why a file at all:** implementation often runs better in a fresh session that reads only the plan, without the research transcript. The file is that hand-off.

## The build

**What happens:** every plan carries two sections copied from `references/build.md`. The **Build Rules** say how to work through the phases: read the phase and the log, build, prove, log. The **Build Log** gets one row per finished phase, with the proof that was run, every departure and its reason, and what is still open.

**Why the plan carries them:** the build often happens in a fresh session, or in another agent, that never loaded this skill.

**Locked and free:** requirements, edge cases, contracts, data shapes and your decisions are locked. The agent asks before it departs from one. Names, file layout and internals are free: builds changed them all the time, and a plan that fixes them only makes the builder choose between a worse structure and a broken promise. A criterion that fails twice for the same reason counts as a departure, so the agent stops hammering on a plan that is wrong. Loosening a test until it passes counts too: in the first tier L eval the builder missed a speed limit and then subtracted the slow part in its test.

**Outlines at tier L:** phases after the first working slice hold only a goal, the IDs they build and a criterion. The builder writes their steps on reaching them. Steps written weeks of work ahead describe code that doesn't exist yet, and the first phases change it.

**Lessons:** after the last phase the agent looks through the log for departures the plan could have foreseen and adds up to three to `master-plans/LESSONS.md`. A build without such a departure adds nothing.

## How the agent finds the skill

The skill's `description` frontmatter is what decides when the skill fires. Most agents keep it in context in every session:

```
Use when the user invokes master-plan or asks for a master plan.
Offer it in one line before building a new feature, app, project, idea, UI,
page, or screen.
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
- **A fallback for every capability.** No question tool: numbered questions. No web: the Unverified section. No subagents: one topic at a time. No file writing: the full plan in chat. Headless: leave the draft and stop.
- **One folder per skill.** `skills/master-plan/SKILL.md`, so the folder name always matches `name`, which the spec and strict validators require.
- **`SKILL.md` stays under 5,000 tokens.** The [spec recommends it](https://agentskills.io/specification), and after a conversation is compacted Claude Code [restores only the first 5,000](https://code.claude.com/docs/en/skills) of a skill, which would cut off step 7. That is why everything only some runs need is in `references/`. Step 6 reads its files in one batch, so they cost one round trip.
