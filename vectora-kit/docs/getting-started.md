# Getting started

From a fresh clone to a first task handled by the AI organization.

## 1. Install and verify

Requires the Node.js version from [package.json](../../package.json) (`engines`). No external dependencies.

```bash
npm run setup:ai     # generate agents for Claude Code and Codex, link skills (default profile: core)
npm run check        # all pre-merge quality gates
```

Expected: `agents:sync — profile "core": 20 of 37 agents generated`, and `gates: no blocking failures` with several project gates reported as NOT CONFIGURED (lint, tests… — you configure them when applying the template).

## 2. Look around (five minutes)

| Read | To learn |
| --- | --- |
| [AGENTS.md](../../AGENTS.md) | What every agent reads first |
| [Concepts](concepts.md) | The vocabulary of the framework |
| [Organization structure](organization/structure.md) | Who does what and how requests are routed |
| [Agent catalog](catalog/agents.md) | All agents, their roles, tier and fallback |
| [vectora-kit/workflows/new-feature.md](../workflows/new-feature.md) | A complete multi-agent flow |
| [examples/team-invitations](https://github.com/vectora-os/kit/tree/main/examples/team-invitations) | The flow on a concrete case, including a council |

## 3. Choose a profile

The `core` profile loads 20 generalist agents. For a web product:

```bash
npm run setup:ai -- --profile web-product
```

Profiles are files in `.agents/profiles/` ([list](installation.md#profiles)); the project picks one in `vectora-kit.yml` (`agents.profile`). `full` loads all 37 agents.

## 4. Give the organization a first task

In Claude Code or Codex at the repository root, describe the request in plain words. The main session uses the [`orchestration`](../../.agents/skills/orchestration/SKILL.md) skill: it picks a workflow, consults Project Brain, routes steps to agents, and asks you for the decisions that are yours. A ready-made kick-off prompt: [vectora-kit/prompts/orchestration/kickoff.md](../prompts/orchestration/kickoff.md).

You stay in charge of: product vision, approving PRDs and ADRs, merging, releasing ([approval matrix](../../policies/approval-matrix.md)).

## 5. Useful commands

```bash
npm run org -- start "<task>"                              # route + plan + start a tracked run
npm run brain -- query "<topic>"                           # what do we already know?
npm run council -- tally <dir> --council architecture       # consensus record from positions
npm run gates -- --stage pre-release                        # release gates
npm run evals                                               # eval cases and coverage
npm run new -- agent <id> | skill <id> | adr "<title>"      # scaffold to the standards
npm run catalog                                              # regenerate the roster after agent changes
```

## 6. Install into your own project

Follow [installation, configuration and commands](installation.md).
