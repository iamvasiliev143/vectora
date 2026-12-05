# Scripts

Zero-dependency Node.js tooling that generates and enforces the framework. Shared model: [lib/org.mjs](lib/org.mjs). Tests: `scripts/tests/` (`npm test`, framework repository only).

| Script | Command | Does |
| --- | --- | --- |
| [sync-agents.mjs](sync-agents.mjs) | `agents:sync`, `agents:check` | Validates all agents and skills; generates runtime agents for the active profile |
| [link-agent-skills.mjs](link-agent-skills.mjs) | `skills:link` | Links the active profile's skills into `.claude/skills/` |
| [catalog.mjs](catalog.mjs) | `catalog`, `catalog:check` | Generates `vectora-kit/docs/catalog/` |
| [validate-framework.mjs](validate-framework.mjs) | `check:framework` | READMEs, incoming links, required sections, actor and path references |
| [brain.mjs](brain.mjs) | `brain -- query/new/check/stats` | Project Brain search, scaffolding, validation |
| [council.mjs](council.mjs) | `council -- tally/charters` | Consensus tally and record |
| [gates.mjs](gates.mjs) | `check`, `gates` | Runs quality gates from `policies/quality-gates.json` |
| [evals.mjs](evals.mjs) | `evals` | Validates eval cases, reports coverage |
| [new.mjs](new.mjs) | `new -- agent/skill/adr/rfc` | Scaffolds artifacts to their standards |
| [setup.mjs](setup.mjs) | `setup:ai` | `skills:link` + `agents:sync` with the same `--profile` |

The link checker lives with its skill: `.agents/skills/documentation/scripts/check-links.mjs` (`check:links`).
