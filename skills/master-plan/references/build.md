# Build Rules and Build Log

Copy the block below into the plan as it stands. The build may run in a session that has only the plan, so the plan carries its own rules.

```markdown
## Build Rules

**Locked**: Requirements, Edge Cases, contracts, data shapes, and every decision the user made. **Free**: names, file layout, internals, step order within a phase; the plan's version is a default to improve on.

For each phase, in order:

1. **Read** the phase, the rows it cites, and the Build Log. Check the code it builds on: where an earlier phase or someone else changed it, correct the phase first. Write an outlined phase's steps into the plan now, using what the log shows.
2. **Build** it.
3. **Prove** it: run its completion criterion and the tests of its edge cases, and look at anything meant to be seen.
4. **Log** it: one row, written before the next phase starts. "Done" means the criterion was met as written, with the proof you ran; a missed one is "Partial", and what you could not run goes under Open.

**Departures**: a free one goes in the log with its reason. For a locked one, stop and ask the user, then edit the section that owns it. Loosening a test or a limit until it passes changes a locked item. With no way to ask, leave the item as it is, log it as open, and go on with what does not depend on it. A criterion that fails twice for the same reason is a departure too: the plan is wrong there, so treat it as one instead of trying a third time.

After the last phase:

1. Run Verification in full and report what failed or stayed open.
2. Read the log for departures the plan could have foreseen. Add up to 3 to `master-plans/LESSONS.md`, one line each: `- <date> <plan>: <what the plan got wrong> → <what to check next time>`. Merge with a line that says the same; at 30 lines, drop the least useful. No such departure, no lesson. Keep secrets and personal data out.
3. If the plan has Session Skills, ask its closing question.

## Build Log

| Phase | Date | Status | Proof | Departures and why | Open |
|---|---|---|---|---|---|
```
