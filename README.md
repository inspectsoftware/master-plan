# master-plan

An [agent skill](https://agentskills.io) for AI coding agents (Claude Code, Codex, Gemini CLI, GitHub Copilot, Grok Build, OpenCode, Devin, Kiro and [more](docs/agents.md)) that turns any prompt, from a half-sentence idea to a detailed spec, into a **Master Plan**: a researched, technically exact brief your agent shows you for confirmation before it writes any code.

```
/master-plan a habit tracker with streaks that works offline
```

The agent doesn't start coding. It first reads every mockup, screenshot, doc and link you attach, reads your project, researches every technology the task touches against official docs and real-world issue reports, grills you on the decisions only you can make, and then hands you a plan. In that plan, every claim has a source, every requirement has its edge cases, every phase has a done-condition, and every new tech stack choice has to justify itself against the alternatives.

Questions arrive as clickable cards in agents that have a question tool (Claude Code's `AskUserQuestion`, Codex's `request_user_input`, Gemini's `ask_user`, and so on), and as numbered questions with a recommended answer everywhere else.

## Why it exists

Most bad AI-written code doesn't come from bad code generation. It comes from a bad start:

- **The prompt was under-specified.** "Add auth" hides a dozen decisions: providers, session strategy, where tokens live, what happens on expiry. The agent makes them silently, and you find out which ones it picked during review.
- **The agent trusted its memory.** Library APIs get renamed, defaults change, packages get deprecated. A model's training data lags every release, so it writes confident code against an API that no longer exists.
- **The agent assumed instead of looking.** It proposes React Query in a project that already uses SWR, or adds a second ORM next to the one in `package.json`.
- **The stack was picked by popularity.** "Next.js + Postgres + Tailwind" gets suggested for everything, whether or not the project needs SSR, relational data or a utility-CSS workflow.
- **"Done" was never defined.** Without a checkable finish line, the agent stops when the code compiles.

master-plan front-loads all of that into one step you can read, challenge and approve. You spend ten minutes reviewing a plan instead of an afternoon unwinding a wrong implementation.

## How it works

You name an [effort level](#effort-levels) or let the agent pick one, then the skill runs seven steps in order. Each step ends on an explicit completion criterion, so the agent can't hand-wave its way to the next one.

| Step | What the agent does | Done when |
|---|---|---|
| 1. References | Reads every image, file and link you supplied; turns mockups into concrete layout, component, copy, color and state facts, and lists the states they leave out | Every reference is cited by what it contributed, or noted as not relevant |
| 2. Inspect and size | Reads manifests, lockfiles, config, entry points, tests, `README`, agent instruction files, ADRs, earlier plans and their lessons, and `git log`, then sizes the task S, M or L and names its [hazards](#hazards-and-review) | Every statement about your project cites a `path:line` or command output, and the tier and hazards are set |
| 3. Grill, round 1 | For large tasks, asks the decisions that need no research (scope, platform, hosting, budget, ...) before researching; for smaller ones, saves them for step 5 | Every such decision is answered, recorded as an assumption, or carried over |
| 4. Research | Settles every claim the plan rests on against official docs, changelogs and specs, plus known issues for each new dependency; checks current versions; runs code or builds a throwaway prototype where reading can't answer | Every technical claim has a source (or is flagged UNVERIFIED when the agent has no web access), and task-specific gotchas are collected |
| 5. Grill, remaining rounds | Asks everything still open, through the agent's question cards, each with a recommended answer: stack choices, trade-offs, edge-case behavior | No decision is silently assumed |
| 6. Write | Fills a fixed Master Plan template, including an **Edge case sweep** per requirement and a **Stack Verdict** per new tech choice, in a file marked DRAFT, and has it reviewed when the task has a hazard | Every section is grounded, every requirement has its edge cases, every phase has a completion criterion |
| 7. Confirm | Summarizes the draft in chat, asks "Confirm and start / Confirm only / Request changes" as a question card, edits the file until you confirm, then removes the DRAFT mark and, if you said so, starts building | You confirm |

### Fast without cutting corners

A run spends its time on research and writing, so that is where the skill saves:

- **Sized to the task.** A small task gets one batch of lookups; a new project gets up to three research subagents at once. The tier limits how wide the agent fans out, never what counts as done.
- **Batched.** Lookups go out together, because every extra round trip makes the model read the whole conversation again.
- **Few interruptions.** Small and medium tasks usually ask everything in one round. Large ones ask the big decisions first, so the agent doesn't research options you would have ruled out.
- **Written once.** The plan goes straight to its file. Changes are edits, not a reprint of the whole plan.

The full design rationale is in **[docs/how-it-works.md](docs/how-it-works.md)**.

### Effort levels

Name the level in the prompt to choose how hard the agent works on the plan:

```
/master-plan full throttle: a habit tracker with streaks that works offline
```

Without one, the agent takes Medium, or High for a large task with a [hazard](#hazards-and-review), tells you in one line, and keeps going. You can change it at any time.

| Effort | What you get | Good for |
|---|---|---|
| **Low** | One batch of research, one round of questions, a short plan. Claims it didn't get to are marked UNVERIFIED | Small or familiar work, a quick first look |
| **Medium** (default) | Research sized to the task, questions until nothing is open, the full edge case sweep and Stack Verdict | Most tasks |
| **High** | Twice the research, second sources for the claims the design depends on, a self-review of the draft, and [session skills](#session-skills) | Unfamiliar stacks, changes that are hard to undo |
| **Full Throttle** | No research limit, claims tested by running code, and independent reviewers that attack the draft until they find nothing new (up to 3 rounds), and [session skills](#session-skills) | Work where a wrong plan is very expensive. It uses by far the most tokens and time |

Every level cites its claims, asks you at least one round of questions, and waits for your confirmation. The effort is separate from the size (S, M, L), which the agent works out from the task.

### Hazards and review

A **hazard** is money, saved data, auth or secrets, concurrency, or anything that can't be undone. When the task touches one, an independent reviewer that sees only the plan and your project tries to break the design, at every effort level. Two things happening at once, a crash halfway, the same request twice: these are the bugs a plan's own author tends to miss.

### The build

Each plan carries its own build rules and a build log, so a fresh session that has only the plan follows them too:

- **Locked and free.** Requirements, edge cases, contracts and your decisions are locked: the agent asks before it departs from one. Names, file layout and internals are free, and it may improve on them.
- **Proof per phase.** Each phase ends with a log row: what ran to prove it, what changed against the plan and why, what is still open.
- **Later phases stay outlines** in large plans. The agent details each one when it gets there, using what the earlier ones taught.
- **Lessons.** When the plan got something wrong that it could have foreseen, the build adds a line to `master-plans/LESSONS.md`, and the next plan reads it.

### Session skills

At High and Full Throttle the agent also writes down what it learned, as up to three short skills: how to run your project's tests, how a library really behaves in the version you use, the gotcha that cost it two tries. Only things it read, ran or confirmed in this run go in, each with its proof.

They sit next to the plan, in `master-plans/<plan>-skills/`, where no other session loads them. The build reads them before each phase and corrects them when they turn out wrong, also when you start it later in a fresh session.

After the last phase, the agent asks what to do with them: **keep in this project**, **keep for all projects**, or **remove them**. Until you answer, nothing is moved or deleted.

### Edge cases

Every requirement is swept against a fixed set of edge-case classes: bad and boundary input, empty and first-run states, slow networks, retries and races, failures and offline, expired sessions and permissions, every viewport, long or translated text, accessibility, and existing data under a new schema. Each case gets its expected behavior and the test that proves it. When the right behavior is a product decision (what a sync conflict keeps, say), the agent asks you about it.

### The Stack Verdict

Every stack choice that is new, changed, or a close call must pass four checks (a tool your project keeps gets one line):

1. **Fit:** which requirements it meets, and how, with sources.
2. **Rivals:** the real alternatives, each with a concrete disqualifier *for this project*. "More popular" doesn't count.
3. **Cost:** the chosen tool's real weaknesses here, and why they're acceptable.
4. **Existing stack:** what the project already uses is the baseline. Switching means naming the requirement it fails and the migration cost.

A justification that would fit any project gets rewritten until it names this one's requirements.

## Install

### Any agent: one command

[`npx skills`](https://github.com/vercel-labs/skills) (Node 22.20+) installs into about 70 agents:

```bash
npx skills add inspectsoftware/master-plan -g -a <agent>
```

`-g` installs for your user (leave it out to install into the current project). On Windows without symlink support, add `--copy`. Install for one target per agent: several agents read more than one skills folder, and two copies make the skill show up twice.

GitHub CLI 2.90+ works too: `gh skill install inspectsoftware/master-plan master-plan --agent <agent> --scope user`.

### Per agent

| Agent | Install | Trigger |
|---|---|---|
| **Claude Code** | `npx skills add inspectsoftware/master-plan -g -a claude-code` | `/master-plan <prompt>` |
| **Codex** (CLI, IDE, ChatGPT desktop) | `npx skills add inspectsoftware/master-plan -g -a codex` | `$master-plan <prompt>` |
| **Gemini CLI** | `gemini skills install https://github.com/inspectsoftware/master-plan --path skills` | "use the master-plan skill to plan …" |
| **GitHub Copilot** (VS Code, CLI) | `npx skills add inspectsoftware/master-plan -g -a github-copilot` | `/master-plan <prompt>` |
| **Grok Build** (formerly Cursor) | `npx skills add inspectsoftware/master-plan -g -a cursor` (Agents Window) or `-a grok` (terminal) | `/master-plan <prompt>` |
| **OpenCode** | `npx skills add inspectsoftware/master-plan -g -a opencode` | `@master-plan <prompt>` |
| **Devin Desktop / Windsurf** | `npx skills add inspectsoftware/master-plan -g -a windsurf` | `/master-plan <prompt>` |
| **Devin CLI** | `npx skills add inspectsoftware/master-plan -g -a devin` | `/master-plan <prompt>` |
| **Kiro CLI** | `npx skills add inspectsoftware/master-plan -g -a kiro-cli` | `/master-plan <prompt>` |
| **Kimi Code** | `npx skills add inspectsoftware/master-plan -g -a kimi-code-cli` | `/skill:master-plan <prompt>` |
| **Factory Droid** | `npx skills add inspectsoftware/master-plan -g -a droid` | `/master-plan <prompt>` |
| **Junie** | `npx skills add inspectsoftware/master-plan -g -a junie` | `/master-plan <prompt>` |
| **Amp** | `npx skills add inspectsoftware/master-plan -g -a amp` | "make a master plan for …" (Amp triggers skills automatically) |
| **Goose** | `npx skills add inspectsoftware/master-plan -g -a goose` | "use the master-plan skill to plan …" |
| **Roo Code** | `npx skills add inspectsoftware/master-plan -g -a roo` | "make a master plan for …" |
| **Cline** | Copy `skills/master-plan` into `~/.cline/skills/` (Cline doesn't read `.agents/skills`) | `/master-plan <prompt>` |
| **Claude.ai / Claude desktop** | Upload [`master-plan.zip`](https://github.com/inspectsoftware/master-plan/releases/latest/download/master-plan.zip) under Customize > Skills | `/master-plan` or just ask |
| **ChatGPT** | Upload [`master-plan.zip`](https://github.com/inspectsoftware/master-plan/releases/latest/download/master-plan.zip) under Plugins > Skills | `@master-plan <prompt>` |

Claude Code is tested. Every other row follows the agent's official docs and is **not yet tested**; if a row is wrong for your agent, please [open an issue](https://github.com/inspectsoftware/master-plan/issues). [docs/agents.md](docs/agents.md) has the full table: skill folders, question tools, web access and quirks per agent.

### As a plugin

Plugin installs work too. They prefix the skill name (`/master-plan:master-plan` in Claude Code), so prefer the skill install above unless you manage everything as plugins. Install one or the other, not both.

| Agent | Command |
|---|---|
| Claude Code | `/plugin marketplace add inspectsoftware/master-plan`, then `/plugin install master-plan@inspectsoftware` |
| Codex | `codex plugin marketplace add inspectsoftware/master-plan`, then `codex plugin add master-plan@inspectsoftware` |
| Copilot CLI | `copilot plugin install inspectsoftware/master-plan` |
| Gemini CLI | `gemini extensions install https://github.com/inspectsoftware/master-plan` |

### Optional companions

The skill works on its own. One other skill makes it better when it's installed:

| Skill | What it adds | Without it |
|---|---|---|
| Firecrawl's `read-docs` | Fetches current library documentation reliably | The agent uses its built-in web search and fetch |

## Usage

**Explicitly:** run the trigger from the table with your idea, feature or task, as vague or as detailed as you like, with an [effort level](#effort-levels) in front if you want a specific one. Or just ask for "a master plan for …".

**Suggested automatically:** when you ask your agent to build a new feature, app, project, idea, UI, page or screen, it offers master-plan in one line before writing code. Say yes to plan first, or ignore it to go straight to coding.

**Reviewing:** the agent writes the plan to a file marked DRAFT and summarizes it in chat, with every assumption and unverified claim spelled out. Open the file to read the rest, or ask for the full plan in chat.

**After confirmation:** the DRAFT mark comes off. Each plan has its own file, `master-plans/YYYY-MM-DD-<slug>.md` (for example `master-plans/2026-12-15-qa-channel.md`), so plans never overwrite each other and the agent never has to ask where to put one. Execute it in the same session, or start a fresh one with "implement master-plans/2026-12-15-qa-channel.md phase 1". A fresh session reads the plan without the research clutter.

**Agent tips:**

- **Codex** shows question cards only in Plan mode; in Default mode the questions arrive as text. Codex 0.176+ also hides skill descriptions from the model, so invoke `$master-plan` by name rather than relying on auto-detection.
- **Gemini CLI** asks your consent before activating the skill, and loads project-level skills only in trusted folders (`/trust`).
- **Agents without web access** still produce a plan; every claim they couldn't check is listed under **Unverified** at the top.

## Docs

- [How it works](docs/how-it-works.md): every step, why it is built that way, and the template section by section.
- [Best practices](docs/best-practices.md): writing seeds, answering question rounds, reviewing a plan, executing it, customizing the skill and troubleshooting.
- [Agent support](docs/agents.md): skill folders, triggers, question tools and quirks for every supported agent.

## Repository layout

```
master-plan/
├── skills/master-plan/
│   ├── SKILL.md                  # the skill
│   └── references/               # read only by the runs that need them
│       ├── low-effort.md         # what Low leaves out
│       ├── high-effort.md        # what High and Full Throttle add
│       ├── stack-verdict.md      # how to justify a stack choice
│       ├── review.md             # who reviews which draft
│       └── build.md              # the build rules and log every plan carries
├── .claude-plugin/               # Claude Code plugin + marketplace (also read by Codex and Copilot)
├── gemini-extension.json         # Gemini CLI extension manifest
├── .github/workflows/scan.yml    # HOL plugin scanner on every push
├── docs/
├── evals/                        # compares two versions of the skill: tokens, cost, time, plan quality, built result
├── README.md
└── LICENSE
```

## Evaluating a change

`evals/run.py` plans three fixed seeds with any git ref of the skill, then scores each plan against the review checklist in [best practices](docs/best-practices.md#reviewing-a-master-plan) without telling the judge which version wrote it. It needs Python 3 and a logged-in `claude` CLI, and spends real usage (each call is capped at $3).

```bash
python evals/run.py run main S --label old       # repeat for M and L
python evals/run.py run worktree S --label new   # your uncommitted changes
python evals/run.py judge
python evals/run.py compare old new
```

`run` plans at the default effort; `--effort high` picks another one. `build` goes on to build the plan, then checks the result: hidden acceptance tests for S and M (`evals/acceptance/`), an independent audit of every requirement and edge case for L. It also records the build log and the lessons. It runs without permission prompts in a temp folder.

```bash
python evals/run.py build worktree M --label new --budget 8           # most USD per call
python evals/run.py build worktree L --label new --budget 15 --fresh  # builds in a session that has only the plan
```

To test session skills from writing them to the closing question, plan and build one seed at High:

```bash
python evals/run.py skills worktree S   # or M, which runs without permission prompts in a temp folder
```

## Releasing

After changing anything in `skills/master-plan/`, rebuild the ZIP for Claude.ai and ChatGPT and attach it to a new release:

```bash
python -c "import shutil; shutil.make_archive('master-plan', 'zip', 'skills', 'master-plan')"
gh release create vX.Y.Z master-plan.zip --title "vX.Y.Z" --notes "..."
```

Bump `version` in `gemini-extension.json` with each release.

## License

[MIT](LICENSE)
