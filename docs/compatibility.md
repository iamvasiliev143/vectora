# Compatibility and versioning

## Framework versions

Vectora Kit follows [Semantic Versioning](https://semver.org/). The version is in the framework's `package.json` and in each installed project's `vectora-kit/lock.json`; `vectora-kit status` compares them.

| Change | Version bump |
| --- | --- |
| Breaking change to an installed contract: canonical agent or skill schema, `vectora-kit.yml` keys, manifest classes, npm script names, runtime CLI commands, file locations | major |
| New agents, skills, workflows, profiles, runtimes, commands; backward-compatible schema additions | minor |
| Content fixes and clarifications, bug fixes in tooling | patch |

Migrations between major versions are described in the changelog and handled by `vectora-kit update` where possible (for example, files generated before 1.0 are recognized and replaced).

## Requirements

| Component | Requirement | Verified |
| --- | --- | --- |
| Node.js | 22 or newer (`engines` in the framework's `package.json`) | Framework tests and gates run in CI on Node 22, 24 and 26; Node 20 is not supported (end of life, and its test runner lacks path patterns) |
| Git | Any recent version | Used for diffs in `npm run org -- review` |
| Operating systems | Windows, macOS, Linux | CI runs on Linux (all supported Node versions) and Windows; macOS is not covered by CI yet. Skill links use junctions on Windows and symlinks elsewhere |

## Agent runtimes

"Format" means files are generated in the documented format of the runtime. "Live" means a real session of the runtime was run against the generated files and the agents behaved as specified. Minimum runtime versions are not pinned yet: a version is recorded here only after a live run on it, never assumed.

| Runtime | Integration | Format | Live verification |
| --- | --- | --- | --- |
| Claude Code | Subagents, skills, `CLAUDE.md` → `AGENTS.md`, settings deny rules | yes | not yet — first pilot pending |
| Codex | Agents (TOML), `AGENTS.md` | yes | not yet |
| OpenCode | Subagents, `AGENTS.md` | yes (best effort) | not yet |
| Cursor | Always-on project rule | yes (best effort) | not yet |
| Windsurf | Always-on workspace rule | yes (best effort) | not yet |
| GitHub Copilot (VS Code) | Repository custom instructions | yes (best effort) | not yet |

To report a verified combination, record the runtime version, the framework version, the profile and the evidence (eval results or a session transcript summary) in a PR that updates this table.

## Changelog

Release history of the framework is kept in its source repository: https://github.com/vectora-os/kit/blob/main/CHANGELOG.md
