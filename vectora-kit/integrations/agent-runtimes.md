# Agent runtimes

The canonical sources are runtime-neutral; `npm run setup:ai` generates files for the runtimes listed in `vectora-kit.yml` (`runtimes`). Adapters: [vectora-kit/scripts/lib/runtimes.mjs](../scripts/lib/runtimes.mjs); all runtimes and what each gets — [installation](../docs/installation.md#runtimes); support status — [compatibility](../docs/compatibility.md).

Claude Code and Codex in detail:

| Source | Claude Code | Codex |
| --- | --- | --- |
| `.agents/agents/<id>.md` | `.claude/agents/<id>.md` (frontmatter `name`, `description`, `skills`, `disallowedTools` for read-only) | `.codex/agents/<id>.toml` (`developer_instructions`) |
| `.agents/agent-preamble.md` | appended to every generated agent | appended to every generated agent |
| `.agents/skills/<id>/` | linked into `.claude/skills/<id>` (junction/symlink) for the active profile | read from `.agents/skills/` |
| `AGENTS.md` | via `CLAUDE.md` (`@AGENTS.md`) | read natively |
| `.mcp.json` / `.codex/config.toml` | project MCP servers (empty by default) | project MCP servers (empty by default) |

- **Profiles** decide what is generated and linked ([activation profiles](../docs/organization/structure.md#activation-profiles)). Switch with `npm run setup:ai -- --profile full`.
- **Read-only enforcement:** Claude Code gets `disallowedTools: Edit, Write, NotebookEdit`; Codex cannot narrow sandbox per agent — start Codex reviewers in read-only mode.
- **Subagents cannot spawn subagents** in Claude Code: multi-agent workflows and councils are orchestrated by the main session using the [`orchestration`](../../.agents/skills/orchestration/SKILL.md) and [`council-deliberation`](../../.agents/skills/council-deliberation/SKILL.md) skills, which are always linked.
- Generated files are never edited or committed; edit the canonical file and rerun `npm run agents:sync`. Every generated file carries a marker; regeneration removes only marked files, so your own agents in the same folders are safe.
