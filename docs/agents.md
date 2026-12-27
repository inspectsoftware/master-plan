# Agent support

master-plan is a standard [Agent Skill](https://agentskills.io/specification): a `SKILL.md` with only spec frontmatter (`name`, `description`, `license`, `compatibility`), and one reference file that is read at High and Full Throttle. Install the whole folder. Any agent that reads Agent Skills can run it. This page lists, per agent, where skills live, how to trigger one, which tool shows question cards, and the quirks that matter for master-plan.

Researched against each agent's official docs on 2026-12-15. Claude Code is tested; every other row is **from official docs, not yet tested**. Agents change fast: if a row is wrong, please [open an issue](https://github.com/inspectsoftware/master-plan/issues).

## Where skills live

The two folders read by the most agents are `.agents/skills/` (project) and `~/.agents/skills/` (user). `npx skills add inspectsoftware/master-plan -g -a <id>` puts the skill wherever each agent looks.

| Agent | `npx skills` id | Project folders | User folders |
|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills` | `~/.claude/skills` |
| Codex | `codex` | `.agents/skills` (cwd up to repo root) | `~/.agents/skills` |
| Gemini CLI | `gemini-cli` | `.gemini/skills`, `.agents/skills` | `~/.gemini/skills`, `~/.agents/skills` |
| GitHub Copilot (VS Code, CLI, cloud agent) | `github-copilot` | `.github/skills`, `.claude/skills`, `.agents/skills` | `~/.copilot/skills`, `~/.agents/skills` |
| Grok Build Agents Window (formerly Cursor) | `cursor` | `.agents/skills`, `.cursor/skills` (also `.claude/skills`, `.codex/skills`) | `~/.agents/skills`, `~/.cursor/skills` |
| Grok Build terminal (`grok`) | `grok` | `.grok/skills` | `~/.grok/skills`, `~/.agents/skills` |
| OpenCode | `opencode` | `.opencode/skills`, `.claude/skills`, `.agents/skills` | `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` |
| Devin Desktop / Windsurf | `windsurf` | `.devin/skills`, `.agents/skills`, `.windsurf/skills` | `~/.config/devin/skills`, `~/.agents/skills`, `~/.codeium/windsurf/skills` |
| Devin CLI | `devin` | `.devin/skills`, `.agents/skills` | `~/.config/devin/skills` |
| Cline | none (copy by hand) | `.cline/skills`, `.clinerules/skills`, `.claude/skills` | `~/.cline/skills` |
| Roo Code | `roo` | `.roo/skills`, `.agents/skills` | `~/.roo/skills`, `~/.agents/skills` |
| Kiro | `kiro-cli` | `.kiro/skills` (CLI 3.7.1+ also `.agents/skills`) | `~/.kiro/skills` |
| Amp | `amp` | `.agents/skills`, `.claude/skills` | `~/.config/agents/skills`, `~/.agents/skills` |
| Goose | `goose` | `.agents/skills`, `.goose/skills`, `.claude/skills` | `~/.agents/skills`, `~/.config/goose/skills` |
| Kimi Code | `kimi-code-cli` | `.kimi-code/skills`, `.agents/skills` | `~/.kimi-code/skills`, `~/.agents/skills` |
| Factory Droid | `droid` | `.factory/skills`, `.agents/skills` | `~/.factory/skills`, `~/.agents/skills` |
| Junie | `junie` | `.junie/skills`, `.agents/skills` (trusted projects) | `~/.junie/skills`, `~/.agents/skills` |
| Claude.ai / Claude desktop | n/a | ZIP upload | Account skills |
| ChatGPT | n/a | ZIP upload (desktop app) | Plugins > Skills |

## Triggers, question cards and capabilities

| Agent | Trigger | Question tool (cards) | Web | Subagents |
|---|---|---|---|---|
| Claude Code | `/master-plan …` | `AskUserQuestion`: 1–4 questions, 2–4 options | yes | yes |
| Codex | `$master-plan …` | `request_user_input`: 1–3 questions, 2–3 options, **Plan mode only** by default | yes (`--search`) | yes |
| Gemini CLI | "use the master-plan skill …" (consent prompt) | `ask_user`: 1–4 questions, 2–4 options (not in headless or IDE mode) | yes | yes |
| Copilot in VS Code | `/master-plan …` | `askQuestions` (experimental, `chat.askQuestions.enabled`) | unverified | yes |
| Copilot CLI | `/master-plan …` | `ask_user` | unverified | yes |
| Grok Build | `/master-plan …` | `AskQuestion`; some models ask in plain text | unverified | yes |
| OpenCode | `@master-plan …` | `question` | yes | yes |
| Devin / Windsurf | `/master-plan …` | `ask_user_question` | yes | yes |
| Cline | `/master-plan …` | `ask_question`: one question per call | fetch only | yes |
| Roo Code | automatic | `ask_followup_question`: one question per call (repo archived 2026-05) | unverified | subtasks |
| Kiro | `/master-plan …` | none: questions arrive as text | yes | yes |
| Amp | automatic | `ask_user_choice` | yes | yes |
| Goose | `/skills master-plan` or "use the master-plan skill" | none: questions arrive as text | built-in skill | yes |
| Kimi Code | `/skill:master-plan …` | `AskUserQuestion`: 1–4 questions, 2–4 options | yes | yes |
| Factory Droid | `/master-plan …` | `AskUser` | yes | yes |
| Junie | `/master-plan …` or `$master-plan …` | none documented: text | yes | yes |
| Claude.ai / desktop | `/master-plan` or ask | clickable choices | unverified | unverified |
| ChatGPT | `@master-plan …` | unverified | unverified | unverified |

## How the skill adapts

The skill names tools by what they do, and every capability it uses has a fallback:

- **Question cards.** Questions are written to fit every question tool above: one sentence ending in "?", a header of at most 12 characters, 2–3 single-select options of 1–5 words with the recommended one first and marked "(Recommended)", no "Other" option (each tool adds free text itself). The effort question has four options; where a tool allows only three, Full Throttle is typed. A tool that takes one question per call gets one call per question. With no tool, or a skipped or canned answer, the agent asks numbered plain-text questions, each with a recommended answer. A skipped or canned answer never counts as consent.
- **Only the main agent asks.** Claude Code, Codex, VS Code, Factory and Devin don't give subagents a question tool, so subagents only research.
- **No web access.** The agent still writes the plan, marks each unchecked claim `UNVERIFIED (no web access)`, and lists them all in the plan's **Unverified** section.
- **No subagents, or only blocking ones.** Only large tasks and Full Throttle use them. The agent asks round 1 first, then researches topic by topic instead of in parallel.
- **No model choice for subagents.** They run on the main model.
- **Session skills** (High and Full Throttle). They sit next to the plan and are read by path, so no agent has to reload its skills during a run. Only a skill you keep goes into the agent's own skills folder.
- **No file writing** (chat apps). The agent presents the full plan in its reply instead of writing a draft file, and writes no session skills.
- **Headless runs.** With no way to ask, the agent writes the draft, gives the summary and stops. The file keeps its DRAFT mark, and session skills stay undecided.

## Quirks worth knowing

- **Codex 0.176+** gives the model only skill names, not descriptions, so automatic offers are weaker. Invoke `$master-plan` by name, or set `omit_skill_descriptions = false` under `[features]` in `~/.codex/config.toml`. For question cards, run it in Plan mode.
- **Gemini CLI** loads project-level skills only in trusted folders and asks before each activation. Skills reload with `/skills reload`.
- **Copilot in VS Code** needs `chat.askQuestions.enabled` for question cards. In Autopilot, the question tool answers "user not available", which the skill treats as no answer.
- **Cline** prefers a global skill over a project skill with the same name.
- **Claude.ai** rejects any frontmatter field outside the spec, which is why `SKILL.md` uses only spec fields.
- **Plugin installs** prefix the skill name (`/master-plan:master-plan` in Claude Code). Install as a plugin or as a skill, not both.

## Sources

[Agent Skills spec](https://agentskills.io/specification) · [npx skills agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) · [Claude Code skills](https://code.claude.com/docs/en/skills) · [AskUserQuestion](https://code.claude.com/docs/en/agent-sdk/user-input) · [Codex skills](https://learn.chatgpt.com/docs/build-skills) · [Codex request_user_input](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/handlers/request_user_input_spec.rs) · [Gemini CLI skills](https://geminicli.com/docs/cli/skills/) · [Gemini ask_user](https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/ask-user.md) · [VS Code agent skills](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) · [VS Code askQuestions](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/contrib/chat/common/tools/builtinTools/askQuestionsTool.ts) · [Copilot CLI skills](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills) · [Grok Build skills](https://docs.grok.com/build/agents-window/skills) · [OpenCode skills](https://opencode.ai/docs/skills/) · [Devin skills](https://docs.devin.ai/cli/extensibility/skills/overview) · [Cline skills](https://docs.cline.bot/customization/skills) · [Roo Code skills](https://roocodeinc.github.io/Roo-Code/features/skills/) · [Kiro skills](https://kiro.dev/docs/skills/) · [Amp skills](https://ampcode.com/docs/customize/skills) · [Goose skills](https://goose-docs.ai/docs/guides/context-engineering/using-skills/) · [Kimi Code skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html) · [Factory skills](https://docs.factory.com/harness/skills) · [Factory AskUser](https://github.com/Factory-AI/factory/blob/main/docs/reference/ask-user-tool.mdx) · [Junie skills](https://junie.jetbrains.com/docs/agent-skills.html) · [Claude.ai skills](https://support.claude.com/en/articles/12512180-use-skills-in-claude) · [ChatGPT skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)
