# Best practices

How to get the most out of master-plan: when to use it, how to write the seed, how to review the plan, and how to carry it out.

## When to use it

**Use it for:**

- A new project, app or prototype you plan to keep.
- A feature that touches several modules, adds a dependency, or changes a data model.
- New UI: a page, a screen, a flow, or a design-system component.
- Anything with an unfamiliar library, API or platform.
- Ideas that are still fuzzy. The grill step exists to sharpen them.

**Skip it for:**

- One-line fixes, renames, copy changes, config tweaks.
- Throwaway scripts and quick experiments.
- Bugs with a known cause. Use a debugging workflow instead.

Rule of thumb: if a wrong first attempt would cost more than ten minutes to undo, plan first.

## Writing the seed

Any seed works, vague or detailed. Some things make the plan better faster:

| Include | Why |
|---|---|
| **Who it's for** and what they're trying to do | Requirements and UI choices depend on the user, not just the feature |
| **Hard constraints**: platform, hosting, budget, deadline, existing accounts | Each one removes a grill question and narrows the stack |
| **Numbers**: users, data size, latency, offline needs | Non-functional requirements decide the stack; numbers make the Stack Verdict sharp |
| **What you already decided** | The agent keeps those as settled decisions instead of re-opening them |
| **What you're unsure about** | The agent focuses research and grilling there |
| **References**: mockups, screenshots, sketches, specs, links, sample data | Each one becomes cited requirements; a mockup pins layout, copy and states far better than words |

Weak seed:

```
/master-plan a dashboard
```

Strong seed:

```
/master-plan an internal dashboard for our 12-person support team showing
ticket volume and SLA breaches from our existing Postgres, read-only,
refreshed every 5 min, hosted on our current Vercel account. I'm unsure
whether to chart client-side or pre-render.
```

Both work. The second one skips about two grill rounds and gets a more specific Stack Verdict.

### Choosing the effort

Put the level in front of the seed: `/master-plan low: …`. Without one the agent takes Medium, or High for a large task with a [hazard](how-it-works.md#hazards).

- **Low** when you know the stack and mostly want the decisions and steps written down. Read the Unverified section before you confirm.
- **Medium** when in doubt. A task with a hazard gets an independent review here too.
- **High** when a mistake is hard to undo: payments, auth, data migrations, a stack nobody on the project knows.
- **Full Throttle** when a wrong plan would cost days. Expect a long run and heavy token use.

You can change it mid-run ("go to high"). Raising it after the draft adds the missing research, review and session skills.

High and Full Throttle also leave you with [session skills](how-it-works.md#session-skills), which pay off most when you will work on the same thing again.

### Attaching references

- **Paste images directly** into the prompt: mockups, screenshots of an app you like, whiteboard photos. The agent reads each one and lists what it shows and what it leaves out.
- **Say what each reference is for.** "R1 is the layout; ignore its colors, R2 is the palette" prevents the agent from treating every pixel as a requirement.
- **Cover the states you care about.** A mockup usually shows only the happy path. If you have designs for empty, loading or error states, attach them; otherwise the agent will propose them as edge cases or ask you.
- **Links work too.** Docs, a competitor's page, a GitHub issue. Name a product ("like Linear's inbox") and the agent researches it, but an actual screenshot is more precise.

## Answering grill rounds

Every run asks at least one round, even when your prompt is detailed; then the round confirms the riskiest assumptions and the biggest choices.

- **Question cards:** in agents with a question tool, each question arrives as a card. The first option is the agent's recommendation, marked "(Recommended)"; click it to accept, or type your own answer in the card's free-text field. A typed answer counts as much as a click.
- **Plain-text questions:** in agents without one, every question comes with a recommended answer. **"Yes" accepts it.** Answer a whole round with "yes to all except Q2: …".
- Say "you decide" when you truly don't care. The agent records its default under **Assumptions**, where you can change it later.
- Push back on a question you think is a fact the agent should look up. Facts are the agent's job, not yours.
- Answers can raise new questions. That's how the frontier moves; it isn't the agent repeating itself.

## Reviewing a Master Plan

The chat shows a summary; the plan itself is the file it names, marked DRAFT until you confirm. Open that file, or ask for the full plan in chat. The plan is grounded by design, which makes it checkable. Review it like a design doc, not like a chat reply:

- [ ] **Unverified:** if this section exists, the agent had no web access for those claims, or ran at Low effort. Check each one, rerun in an agent with web search, or raise the effort.
- [ ] **Objective:** is the done-condition something you could actually observe?
- [ ] **Context:** do the `path:line` citations match your project? Open two or three of them.
- [ ] **References:** is every attachment listed, and does each requirement drawn from one cite it?
- [ ] **Requirements:** are the non-functional ones numbers, not adjectives?
- [ ] **Edge Cases:** does every requirement have its edge cases or an explicit "none"? Think of the worst user you've had; is their case there?
- [ ] **Stack Verdict:** does each justification name *this* project's requirements? Would it be just as true for any other project? If so, push back.
- [ ] **Stack Verdict:** does every choice list real costs? An empty Cost is a red flag.
- [ ] **Existing stack:** if the plan swaps a tool you already use, is the migration cost spelled out?
- [ ] **Phases:** does each one have a checkable completion criterion?
- [ ] **Pitfalls:** do they have sources? Click one.
- [ ] **Assumptions:** read every one. This is where silent decisions would hide.
- [ ] **Out of Scope:** is anything you need missing from the plan and listed here?

Pick **Request changes** on the confirmation card (or just type) and say what to change in plain language: "drop phase 4", "use SQLite instead and redo the verdict", "add i18n". The agent edits those sections of the file, tells you what changed, and asks again. You can also edit the file yourself before confirming; your edits are kept.

### Spotting a weak Stack Verdict

Weak (would fit any project):

> **Frontend: Next.js.** Popular, great developer experience, large ecosystem, good performance.

Strong (names this project):

> **Frontend: Next.js 16 (App Router).**
> *Fit:* Req 3 needs SEO-indexable product pages → static generation with on-demand revalidation ([docs](…)). Req 5 needs the existing Vercel account → zero-config deploy.
> *Rivals:* Astro loses on Req 6 (authenticated dashboard with heavy client state, where islands become most of the app). Remix/React Router 7 meets Req 3 but has no ISR equivalent for its 50k product pages without a CDN layer.
> *Cost:* App Router caching semantics are a known source of stale-data bugs ([issue](…)); countered in Pitfalls #2.
> *Existing stack:* project already on Next.js 15, so this is a minor upgrade, not a switch.

## Executing the plan

- **Start from the card.** "Confirm and start" builds right away, which suits small and medium plans.
- **Go phase by phase.** Each phase has a completion criterion. Hold the agent to it before starting the next one.
- **Use a fresh session for big plans.** Pick "Confirm only"; the plan is in `master-plans/YYYY-MM-DD-<slug>.md`. A new session that starts from "implement master-plans/2026-12-15-qa-channel.md phase 2" gets the plan without the research transcript taking up context.
- **Read the Build Log.** One row per phase: the proof, what was built differently and why, and what is still open. "Open" is your list of things only you can test.
- **Expect a question when something locked has to change.** The plan's Build Rules let the agent change names and internals by itself, but not requirements, edge cases, contracts or your decisions.
- **Glance at `master-plans/LESSONS.md`** now and then. Every later plan in this project reads it, so correct a wrong line or delete it.
- **Answer the question about the session skills.** After the last phase at High or Full Throttle, the agent lists what each skill holds. Keep one if you would want it in the next task, and read it first: a kept skill is an instruction for every later session. You can mix: "keep only the first".
- **Commit the plan with the code**, but not a `-skills` folder you haven't decided on. The plan records why the stack and architecture look the way they do.
- **Keep every plan.** Each one gets its own dated file, and new plans read the earlier ones in `master-plans/` that touch the same area, so the folder becomes a decision log. A root `MASTER-PLAN.md` from older versions of the skill is left alone; move it into `master-plans/` yourself if you want it with the rest.

## Customizing the skill

The skill is plain Markdown: `skills/master-plan/SKILL.md` has the steps, and the files in `skills/master-plan/references/` hold what only some runs need. Fork the repo, or edit your installed copy.

**Safe to change:**

- Add or remove template sections. A team might add "Accessibility", "Cost estimate" or "Rollout".
- Change where the plan is saved, for example `docs/plans/<name>.md`.
- Adjust the research budgets in the tier table, or what each level does in the effort table.
- Add house sources to step 4: an internal wiki, a company ADR repo.
- Tighten the trigger list in the `description` if the offer fires too often for you.

**Change carefully (load-bearing):**

- The "Done when" lines. They prevent premature completion; weakening them makes plans shallower.
- The facts-versus-decisions split in step 3. Merging them makes the agent ask you things it should look up.
- The rule that a justification fitting any project has failed. That one rule stops most generic stack advice.
- The edge case sweep's fixed list. Replacing it with "consider edge cases" brings back happy-path plans; add classes freely, but keep the list.
- The DRAFT line, removed only after approval. It is what stops a later session from building an unreviewed plan.
- The tier table's rule that it bounds breadth, not rigor. Letting a tier relax the "Done when" lines makes small plans unreliable.
- The batching rule, and no research subagents below tier L except at Full Throttle. In testing, one lone research subagent used more tokens than the main agent needed for the same research.
- The Build Rules in `references/build.md`. They are copied into every plan, so they have to make sense to an agent that never saw the skill, and every line is paid for in every plan.
- The question format. Its limits (2–3 options, 12-character headers, "(Recommended)" first, no "Other") are the common ground of every agent's question tool; loosening them breaks cards on the strictest agents.
- The size of `SKILL.md`. It is just under 5,000 tokens, and Claude Code restores no more than that after compacting a conversation, so a longer file loses step 7. Put rules that only some runs need into `references/`. To measure it, send the text through `claude -p --output-format json --tools ""`, once with it and once without, and compare the input tokens, cached ones included.
- The proof on every session skill line, and the limit of three. Skills written from model memory [make results worse](https://arxiv.org/html/2602.12670v1).
- Spec-only frontmatter. Adding fields like `argument-hint` or `disable-model-invocation` makes Claude.ai and the spec validator reject the skill.

Keep the `description` short: most agents keep it in context in every session.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| The agent never offers master-plan | The skill isn't in a folder your agent reads, or the session started before you installed it | Check your agent's folder in [agents.md](agents.md), then start a new session. In Codex 0.176+, invoke `$master-plan` by name: Codex hides skill descriptions from the model |
| The skill shows up twice | Installed both as a skill and as a plugin, or into two folders the agent reads | Remove one copy |
| Questions come as text, not cards | The agent has no question tool, or not in this mode (Codex outside Plan mode, VS Code without `chat.askQuestions.enabled`, some Grok models) | Expected fallback; answer with "yes" or your choice. For cards, switch mode or setting per [agents.md](agents.md) |
| It offers too often | The build triggers are broad on purpose | Ignore the offer, or narrow the trigger list in `description` |
| Versions in the plan look outdated, or a long Unverified section | Web access was blocked or unavailable during research | Allow web search/fetch for the session, or install a docs tool such as Firecrawl, then ask the agent to re-check the Unverified claims |
| Grill questions are about facts | The agent skipped the lookup | Answer "look it up". Facts are its job |
| Stack Verdict reads like marketing copy | The fails-for-any-project rule wasn't applied | Quote the rule back: "this justification would fit any project; redo it against my requirements" |
| An attached image isn't reflected in the plan | Step 1 skimmed or skipped it | Point at it: "R2 isn't cited anywhere, redo step 1 for it" |
| Plan is huge for a small task | The task was sized too high, or didn't need a Master Plan | Say "tier S" or pick Low effort, or skip the skill; see "When to use it" |
| Research feels thin for a risky task | The task was sized too low, or the effort is too low for the risk | Say "tier L" in your prompt or in round 1, or raise the effort to High |
| It picked an effort you didn't want | No level was named | Say the level ("medium"), or name it in the prompt: `/master-plan medium: …` |
| The agent says a file in `references/` is missing | Only `SKILL.md` was copied | Install the whole `master-plan` folder, including `references/` |
| A plan lists undecided session skills | The build ended before you answered, or the move into the skills folder was refused | Tell the agent to keep or remove them, or delete the plan's `-skills` folder |
| A skill you kept doesn't show up | Many agents read their skills folder only at the start | Start a new session |
| A plan file says DRAFT | It was never confirmed (an abandoned or headless run) | Review and confirm it, or delete it; later plans don't treat it as decided |
