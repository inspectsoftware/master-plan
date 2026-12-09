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
| **What you already decided** | Claude keeps those as settled decisions instead of re-opening them |
| **What you're unsure about** | Claude focuses research and grilling there |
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

### Attaching references

- **Paste images directly** into the prompt: mockups, screenshots of an app you like, whiteboard photos. Claude reads each one and lists what it shows and what it leaves out.
- **Say what each reference is for.** "R1 is the layout; ignore its colors, R2 is the palette" prevents Claude from treating every pixel as a requirement.
- **Cover the states you care about.** A mockup usually shows only the happy path. If you have designs for empty, loading or error states, attach them; otherwise Claude will propose them as edge cases or ask you.
- **Links work too.** Docs, a competitor's page, a GitHub issue. Name a product ("like Linear's inbox") and Claude researches it, but an actual screenshot is more precise.

## Answering grill rounds

- Every question comes with a recommended answer. **"Yes" accepts it.** Answer a whole round with "yes to all except Q2: …".
- Say "you decide" when you truly don't care. Claude records its default under **Assumptions**, where you can change it later.
- Push back on a question you think is a fact Claude should look up. Facts are Claude's job, not yours.
- Answers can raise new questions. That's how the frontier moves; it isn't Claude repeating itself.

## Reviewing a Master Plan

The plan is grounded by design, which makes it checkable. Review it like a design doc, not like a chat reply:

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

Ask for changes in plain language: "drop phase 4", "use SQLite instead and redo the verdict", "add i18n". Claude revises and shows the full plan again.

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

- **Go phase by phase.** Each phase has a completion criterion. Hold Claude to it before starting the next one.
- **Use a fresh session for big plans.** After approval, `MASTER-PLAN.md` is in the project root. A new session that starts from "implement MASTER-PLAN.md phase 2" gets the plan without the research transcript taking up context.
- **Update the plan when reality disagrees.** If implementation shows a wrong assumption, have Claude edit `MASTER-PLAN.md` before moving on, so the file stays true for later phases and later sessions.
- **Commit the plan with the code.** It records why the stack and architecture look the way they do.

## Customizing the skill

`SKILL.md` is plain Markdown. Fork it, or edit your local copy.

**Safe to change:**

- Add or remove template sections. A team might add "Accessibility", "Cost estimate" or "Rollout".
- Change where the plan is saved, for example `docs/plans/<name>.md`.
- Add house sources to step 3: an internal wiki, a company ADR repo.
- Tighten the trigger list in the `description` if the offer fires too often for you.

**Change carefully (load-bearing):**

- The "Done when" lines. They prevent premature completion; weakening them makes plans shallower.
- The facts-versus-decisions split in step 4. Merging them makes Claude ask you things it should look up.
- The rule that a justification fitting any project has failed. That one rule stops most generic stack advice.
- The edge case sweep's fixed list. Replacing it with "consider edge cases" brings back happy-path plans; add classes freely, but keep the list.
- Saving only after approval.

Keep the `description` short: it sits in Claude's context in every session.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Claude never offers master-plan | The skill isn't installed where Claude Code looks, or the session started before you installed it | Check that `~/.claude/skills/master-plan/SKILL.md` exists, then start a new session |
| It offers too often | The build triggers are broad on purpose | Ignore the offer, or narrow the trigger list in `description` |
| Versions in the plan look outdated | Web access was blocked or unavailable during research | Allow web search/fetch for the session, or install the Firecrawl plugin, then ask Claude to re-check versions |
| Grill questions are about facts | Claude skipped the lookup | Answer "look it up". Facts are its job |
| Stack Verdict reads like marketing copy | The fails-for-any-project rule wasn't applied | Quote the rule back: "this justification would fit any project; redo it against my requirements" |
| An attached image isn't reflected in the plan | The References section should list it | Point at it: "R2 isn't cited anywhere, redo step 1 for it" |
| Plan is huge for a small task | The task didn't need a Master Plan | Skip the skill for small tasks; see "When to use it" |
