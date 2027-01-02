# Review

Edit the written draft until it holds. Which reviews run:

| | No hazard | Hazard |
|---|---|---|
| Low, Medium | None | Skeptic |
| High | Self-review | Self-review, then skeptic |
| Full Throttle | Self-review, then panel | Self-review, then panel |

- **Self-review**: reread the file once as the implementer who has only the plan. Fix every step that needs a guess, every requirement no phase builds, every edge case the design does not deliver, and every session skill line without its proof.
- **Skeptic**: one read-only subagent on your own model, one round. Brief it with the plan path, the project, the hazards, and nothing of your reasoning. Its job: break the design where the hazards are. It walks each hazard through the steps in the order the code will run them: two of them at once, a crash between any two steps, the same request twice, a reply that never comes, old data, someone else's data. It replies with at most 8 findings, worst first, one line each: `sequence of events | what goes wrong | plan section`, or "none".
- **Panel**: up to 3 read-only subagents at once, each given only the plan path, the project, and one job: break the design as the skeptic does, plus its edge cases; dry-run the phases against the real code; check that each cited source says what the plan and its session skills claim. Send a new round until one finds nothing that changes the plan, 3 rounds at most.

Verify each finding yourself and fix the real ones in the section that owns them, with an edge case row and its test. A finding that turns on a user's decision is asked, never settled silently. Findings still open go under Risks.

Without subagents, do each job yourself as a separate pass over the file.
