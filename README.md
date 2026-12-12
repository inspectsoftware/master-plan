# master-plan

A [Claude Code](https://claude.com/claude-code) agent skill that turns any prompt, from a half-sentence idea to a detailed spec, into a **Master Plan**: a researched, technically exact brief Claude shows you for confirmation before it writes any code.

```
/master-plan a habit tracker with streaks that works offline
```

Claude doesn't start coding. It first reads every mockup, screenshot, doc and link you attach, reads your project, researches every technology the task touches against official docs and real-world issue reports, asks you only the questions it can't answer itself, and then hands you a plan. In that plan, every claim has a source, every requirement has its edge cases, every phase has a done-condition, and every tech stack choice has to justify itself against the alternatives.

## Why it exists

Most bad AI-written code doesn't come from bad code generation. It comes from a bad start:

- **The prompt was under-specified.** "Add auth" hides a dozen decisions: providers, session strategy, where tokens live, what happens on expiry. The agent makes them silently, and you find out which ones it picked during review.
- **The agent trusted its memory.** Library APIs get renamed, defaults change, packages get deprecated. A model's training data lags every release, so it writes confident code against an API that no longer exists.
- **The agent assumed instead of looking.** It proposes React Query in a project that already uses SWR, or adds a second ORM next to the one in `package.json`.
- **The stack was picked by popularity.** "Next.js + Postgres + Tailwind" gets suggested for everything, whether or not the project needs SSR, relational data or a utility-CSS workflow.
- **"Done" was never defined.** Without a checkable finish line, the agent stops when the code compiles.

master-plan front-loads all of that into one step you can read, challenge and approve. You spend ten minutes reviewing a plan instead of an afternoon unwinding a wrong implementation.

## How it works

The skill runs six steps in order. Each step ends on an explicit completion criterion, so Claude can't hand-wave its way to the next one.

| Step | What Claude does | Done when |
|---|---|---|
| 1. References | Reads every image, file and link you supplied; turns mockups into concrete layout, component, copy, color and state facts, and lists the states they leave out | Every reference is cited by what it contributed, or noted as not relevant |
| 2. Inspect | Reads manifests, lockfiles, config, entry points, tests, `README`/`CLAUDE.md`, ADRs and `git log` | Every statement about your project cites a `path:line` or command output |
| 3. Research | Checks official docs, changelogs and specs, plus field knowledge from GitHub issues, migration guides and postmortems; checks current versions | Every technical claim has a source, every version is checked, task-specific gotchas are collected |
| 4. Grill | Asks you the decisions only you can make, in batched rounds with a recommended answer for each | No decision is silently assumed |
| 5. Write | Fills a fixed Master Plan template, including an **Edge case sweep** per requirement and a **Stack Verdict** per tech choice | Every section is grounded, every requirement has its edge cases, every phase has a completion criterion |
| 6. Confirm | Presents the full plan and revises until you approve, then saves `MASTER-PLAN.md` | You say yes |

The full design rationale is in **[docs/how-it-works.md](docs/how-it-works.md)**.

### Edge cases

Every requirement is swept against a fixed set of edge-case classes: bad and boundary input, empty and first-run states, slow networks, retries and races, failures and offline, expired sessions and permissions, every viewport, long or translated text, accessibility, and existing data under a new schema. Each case gets its expected behavior and the test that proves it. When the right behavior is a product decision (what a sync conflict keeps, say), Claude asks you about it.

### The Stack Verdict

When a plan includes a tech stack, every choice must pass four checks:

1. **Fit:** which requirements it meets, and how, with sources.
2. **Rivals:** the real alternatives, each with a concrete disqualifier *for this project*. "More popular" doesn't count.
3. **Cost:** the chosen tool's real weaknesses here, and why they're acceptable.
4. **Existing stack:** what the project already uses is the baseline. Switching means naming the requirement it fails and the migration cost.

A justification that would fit any project gets rewritten until it names this one's requirements.

## Install

The repo *is* the skill folder: clone it straight into your skills directory.

**macOS / Linux**

```bash
git clone https://github.com/inspectsoftware/master-plan ~/.claude/skills/master-plan
```

**Windows (PowerShell)**

```powershell
git clone https://github.com/inspectsoftware/master-plan "$env:USERPROFILE\.claude\skills\master-plan"
```

**One project only:** clone into `<project>/.claude/skills/master-plan` instead and commit it, so everyone on the project gets it.

Update later with `git pull` inside that folder.

### Optional companions

The skill works on its own. Two other skills make it better when they're installed:

| Skill | What it adds | Without it |
|---|---|---|
| [`grilling`](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) from mattpocock/skills | A structured interview that maps open decisions as a tree and asks them round by round | Claude runs a simplified version of the same rounds itself |
| `firecrawl:read-docs` from the Firecrawl plugin | Fetches current library documentation reliably | Claude uses built-in web search and fetch |

## Usage

**Explicitly:**

```
/master-plan <your idea, feature or task, as vague or as detailed as you like>
```

Or just ask for "a master plan for …".

**Suggested automatically:** when you ask Claude to build a new feature, app, project, idea, UI, page or screen, it offers master-plan in one line before writing code. Say yes to plan first, or ignore it to go straight to coding.

**After approval:** the plan is saved as `MASTER-PLAN.md` in the project root. Execute it in the same session, or start a fresh one with "implement MASTER-PLAN.md phase 1". A fresh session reads the plan without the research clutter.

## Docs

- [How it works](docs/how-it-works.md): every step, why it is built that way, and the template section by section.
- [Best practices](docs/best-practices.md): writing seeds, answering grill rounds, reviewing a plan, executing it, customizing the skill and troubleshooting.

## Repository layout

```
master-plan/
├── SKILL.md              # the skill itself: the only file Claude loads
├── README.md
├── LICENSE
└── docs/
    ├── how-it-works.md
    └── best-practices.md
```

Claude Code reads only `SKILL.md`. The other files are for people.

## License

[MIT](LICENSE)
