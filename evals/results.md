# Results

## Headless eval, 2026-12-21, unreleased changes against v1.2.0

Two runs per version and seed with `run.py` on Opus, judged on the 13 checks in `docs/best-practices.md`. Tier L was not run: the account's usage limit was reached first.

| Seed | Total tokens | Cost | Seconds | Scores |
|---|---|---|---|---|
| S | 448k → 449k (0%) | $0.57 → $0.53 (-7%) | 57 → 44 (-23%) | 10, 11 → 12, 11 |
| M | 1,278k → 1,050k (-18%) | $1.23 → $1.18 (-4%) | 169 → 173 (+2%) | 11, 10 → 11, 10 |

- The M ranges overlap (old 1,187k to 1,368k, new 900k to 1,199k), so read that row as a hint, not a proof.
- One S run used an earlier wording. An M run on that wording used 997k tokens but scored 9 and left out the walk through the edge case rows, so the walk was added; that run is not in the table.
- A second judge looked for design bugs in the M plans. In both versions it found that someone with `TODO_FILE` set to a shared path loses sight of their list after the migration. The **Existing users** class was added to the sweep for this. It and a final trim have not been run.

## Smoke tests, 2026-12-16

Not the full eval: `run.py` needs a headless login that had expired, so these runs used subagents in a desktop session. S and M seeds only, measured from the prompt to the confirmed and saved plan. "Old" is `a90c2f0`.

The target was tokens -30%, seconds -20%, and no score lower. **No iteration met it.** The skill ships iteration 2's rules, because iteration 3 was faster but its M plans had a concurrency bug.

### Iteration 3: run code only for claims no source settles

Average of two runs per version and seed.

| Seed | Total tokens | Output tokens | Seconds |
|---|---|---|---|
| S | 739k → 718k (-3%) | 18.8k → 12.7k (-33%) | 179 → 123 (-31%) |
| M | 1,044k → 1,092k (+5%) | 33.8k → 28.0k (-17%) | 325 → 280 (-14%) |

Each new plan against a different old one, judged blind on 13 checks:

| Seed | Old | New | Preferred |
|---|---|---|---|
| S | 11 | 11 | new, small gap |
| S | 12 | 12 | new, small gap |
| M | 12 | 13 | new, small gap |
| M | 12 | 11 | old, small gap |

Both new M plans read the database state in several queries before taking the lock, so simultaneous first runs sometimes fail. The judges reproduced it in 3 of 40 and 13 of 100 rounds. The iteration 2 plan passed a smaller test of the same kind (4 rounds).

### Iteration 2: all run-only claims tested in one script

One run per seed, against the first old run. One compatibility rule was narrowed afterwards, from "files, settings, and commands" to "files and settings", and has only run as part of iteration 3.

| Seed | Total tokens | Output tokens | Seconds | Checklist | Preferred |
|---|---|---|---|---|---|
| S | 748k → 782k (+5%) | 21.1k → 14.8k (-30%) | 201 → 141 (-30%) | 12 → 12 | new, small gap |
| M | 1,039k → 1,107k (+7%) | 34.1k → 34.8k (+2%) | 313 → 346 (+11%) | 12 → 13 | new, small gap |

### Earlier

- One research subagent alone used 860k tokens on the M seed. Subagents are now limited to tier L.
- Without the stricter edge case rules, S took 86 seconds and 711k tokens, M took 255 seconds and 1,310k tokens. The judge preferred the old plan on both, by a small gap.

### Reading the totals

Every model call re-reads about 58k tokens of this session's fixed context. At 8 to 11 calls per run that is 50 to 70% of each total, in both versions, so only fewer calls can move it much. A session with a smaller fixed context would show different percentages.
