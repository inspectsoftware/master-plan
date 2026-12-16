import argparse
import json
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
from pathlib import Path

EVALS = Path(__file__).resolve().parent
REPO = EVALS.parent
RUNS = EVALS / "runs"
SEEDS = json.loads((EVALS / "seeds.json").read_text(encoding="utf-8"))
CHECKLIST = REPO / "docs" / "best-practices.md"
TOOLS = "Read,Glob,Grep,Write,Edit,WebSearch,WebFetch,Agent,Skill,ToolSearch,Bash(git log:*),Bash(ls:*),Bash(npm view:*)"
ANSWER = "Yes to all recommended answers."
MAX_ANSWERS = 4


def claude(prompt, cwd, model, *flags):
    command = [shutil.which("claude"), "-p", "--output-format", "json", "--model", model,
               "--max-budget-usd", "3", "--setting-sources", "project", "--strict-mcp-config", *flags]
    done = subprocess.run(command, input=prompt, cwd=cwd, capture_output=True, text=True, encoding="utf-8")
    try:
        reply = json.loads(done.stdout)
    except json.JSONDecodeError:
        sys.exit(f"claude returned no JSON: {done.stdout}{done.stderr}")
    if reply["is_error"]:
        sys.exit(f"claude failed ({reply['subtype']}): {reply.get('result')}")
    return reply


def find_plan(workdir, reply_text):
    saved = sorted((workdir / "master-plans").glob("*.md"))
    if saved:
        return saved[-1].read_text(encoding="utf-8")
    return reply_text if re.search(r"^# Master Plan", reply_text, re.M) else None


def total(replies):
    models = [usage for reply in replies for usage in reply["modelUsage"].values()]
    fields = ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens")
    tokens = {field: sum(usage[field] for usage in models) for field in fields}
    return {
        "tokens": sum(tokens.values()),
        **tokens,
        "cost_usd": round(sum(reply["total_cost_usd"] for reply in replies), 4),
        "seconds": round(sum(reply["duration_ms"] for reply in replies) / 1000),
        "turns": sum(reply["num_turns"] for reply in replies),
        "subagents": sum(reply["subagent_stats"]["spawned"] for reply in replies),
    }


def export_plugin(ref, target):
    for path in ("skills/master-plan/SKILL.md", ".claude-plugin/plugin.json"):
        file = target / path
        file.parent.mkdir(parents=True, exist_ok=True)
        if ref == "worktree":
            shutil.copy(REPO / path, file)
        else:
            file.write_bytes(subprocess.check_output(["git", "show", f"{ref}:{path}"], cwd=REPO))


def run(args):
    seed = SEEDS[args.seed]
    scratch = Path(tempfile.mkdtemp(prefix="master-plan-eval-"))
    plugin, workdir = scratch / "plugin", scratch / "project"
    export_plugin(args.ref, plugin)
    if seed["fixture"]:
        shutil.copytree(EVALS / "fixtures" / seed["fixture"], workdir)
    else:
        workdir.mkdir()

    flags = ["--plugin-dir", str(plugin), "--allowedTools", TOOLS]
    replies = [claude(f"/master-plan:master-plan {seed['prompt']}", workdir, args.model, *flags)]
    while not (plan := find_plan(workdir, replies[-1]["result"])):
        if len(replies) > MAX_ANSWERS:
            sys.exit(f"no plan after {MAX_ANSWERS} answers; see {scratch}")
        replies.append(claude(ANSWER, workdir, args.model, "--resume", replies[-1]["session_id"], *flags))

    RUNS.mkdir(exist_ok=True)
    result = {"ref": args.ref, "seed": args.seed, "model": args.model, "replies": len(replies), **total(replies)}
    (RUNS / f"{args.label}-{args.seed}.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    (RUNS / f"{args.label}-{args.seed}.md").write_text(plan, encoding="utf-8")
    print(json.dumps(result, indent=2))


def judge(args):
    items = re.findall(r"^- \[ \] (.+)$", CHECKLIST.read_text(encoding="utf-8"), re.M)
    numbered = "\n".join(f"{number}. {item}" for number, item in enumerate(items, 1))
    for plan in sorted(RUNS.glob("*.md")):
        seed = SEEDS[plan.stem.rsplit("-", 1)[1]]
        text = re.sub(r"^> \*\*DRAFT.*\n", "", plan.read_text(encoding="utf-8"), flags=re.M)
        prompt = (
            f"Score this plan, written for the request: {seed['prompt']}\n\n"
            "For each numbered check answer true if the plan passes it or it cannot apply to this request, "
            "false if it fails. Judge substance, not length. Reply with only a JSON object mapping each "
            f"number to {{\"pass\": bool, \"why\": \"one sentence\"}}.\n\nChecks:\n{numbered}\n\nPlan:\n{text}"
        )
        reply = claude(prompt, tempfile.gettempdir(), args.model, "--tools", "")["result"]
        verdict = json.loads(reply[reply.index("{"):reply.rindex("}") + 1])
        if len(verdict) != len(items):
            sys.exit(f"judge scored {len(verdict)} of {len(items)} checks for {plan.name}")
        result_file = plan.with_suffix(".json")
        result = json.loads(result_file.read_text(encoding="utf-8"))
        result |= {"score": sum(item["pass"] for item in verdict.values()), "verdict": verdict}
        result_file.write_text(json.dumps(result, indent=2), encoding="utf-8")
        print(plan.stem, result["score"], "/", len(items))


def compare(args):
    print("| Seed | Tokens | Cost | Seconds | Score |\n|---|---|---|---|---|")
    changes = {"tokens": [], "seconds": []}
    for seed in SEEDS:
        old, new = (json.loads((RUNS / f"{label}-{seed}.json").read_text(encoding="utf-8")) for label in (args.old, args.new))
        for metric, values in changes.items():
            values.append(new[metric] / old[metric] - 1)
        print(f"| {seed} | {old['tokens']:,} → {new['tokens']:,} ({changes['tokens'][-1]:+.0%}) "
              f"| ${old['cost_usd']:.2f} → ${new['cost_usd']:.2f} "
              f"| {old['seconds']} → {new['seconds']} ({changes['seconds'][-1]:+.0%}) "
              f"| {old.get('score')} → {new.get('score')} |")
    print(f"\nMedian: tokens {statistics.median(changes['tokens']):+.0%}, seconds {statistics.median(changes['seconds']):+.0%}")


parser = argparse.ArgumentParser()
commands = parser.add_subparsers(required=True)
run_parser = commands.add_parser("run", help="plan one seed with the skill from a git ref, or 'worktree'")
run_parser.add_argument("ref")
run_parser.add_argument("seed", choices=SEEDS)
run_parser.add_argument("--label", required=True)
run_parser.set_defaults(action=run)
judge_parser = commands.add_parser("judge", help="score every plan in runs/ against the review checklist")
judge_parser.set_defaults(action=judge)
compare_parser = commands.add_parser("compare", help="print the results table for two labels")
compare_parser.add_argument("old")
compare_parser.add_argument("new")
compare_parser.set_defaults(action=compare)
for command in (run_parser, judge_parser):
    command.add_argument("--model", default="opus")
args = parser.parse_args()
args.action(args)
