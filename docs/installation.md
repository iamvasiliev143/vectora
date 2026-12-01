# Installation, configuration and commands

Vectora Kit installs into any repository: a new project, an existing codebase in any language, a solo project or an enterprise monorepo. It needs Node.js (version in `engines` of the framework's `package.json`) only to run its zero-dependency tooling; your product can be written in anything.

## Install

```bash
cd my-project
npx vectora-os/kit init
npx vectora-os/kit init --profile solo-dev --runtimes claude,cursor
npx vectora-os/kit init --dry-run       # show what would change
```

npx fetches the installer straight from the GitHub repository; there is no npm package to install.

### pnpm, Yarn and Bun projects

Run the installer with the project's own package manager. npm refuses to run any command, `npx` included, in a project whose `package.json` declares another package manager in `devEngines.packageManager` with `onFail: "error"` (`EBADDEVENGINES`):

```bash
pnpm dlx github:vectora-os/kit init
yarn dlx github:vectora-os/kit init
bunx github:vectora-os/kit init
```

The installed tooling detects the project's package manager (`packageManager` in `package.json`, then `devEngines.packageManager`, then the lockfile, otherwise npm): quality gates run project scripts through it; hints, task cards and generated agent files name it, e.g. `pnpm run check`, `pnpm run brain query "<topic>"` (pnpm, Yarn and Bun need no `--` before script arguments). The seeded `.github/workflows/ai-checks.yml` is built for it as well: package manager setup, dependency install from the lockfile, the Node version from `.nvmrc` or `.node-version`. The commands below use npm; substitute your package manager.

`init` detects the stack (from `package.json` dependencies and files such as `Dockerfile`, `go.mod`, `project.godot`), picks a project type and profile, writes `.aios.yml`, installs the framework, and runs `npm run setup:ai`. Then:

1. Review `.aios.yml`.
2. Fill in the project part of `AGENTS.md` (name, repository map, project invariants) and `project-brain/context/`.
3. Configure the project gates (lint, tests, secret scan) in `policies/quality-gates.json`.
4. Run `npm run check` and commit, including `.aios/lock.json`.

### What gets installed

The rules are in the framework's installation manifest (`aios.manifest.json`):

| Class | Examples | On `update` |
| --- | --- | --- |
| **managed** — framework files | `.agents/`, `workflows/`, `playbooks/`, `templates/`, `checklists/`, `standards/`, `policies/`, `prompts/`, `runtime/`, `scripts/`, `evals/`, `integrations/`, framework docs in `docs/` | Replaced if you did not change them; if you did, yours is kept and the new version is written next to it as `<file>.aios-new` |
| **seed** — project-owned starting points | `.aios.yml`, `docs/glossary.md`, `docs/adr/README.md`, `project-brain/context/*`, `.github/` workflow and PR template | Created once if missing, never touched again |
| **blocks** — shared files | `AGENTS.md` and `docs/README.md` (a block between `aios:start`/`aios:end` markers), `.gitignore` (a marked block), `CLAUDE.md` (`@AGENTS.md` line), `package.json` (scripts), `.claude/settings.json` (deny rules) | Only the Vectora Kit part is refreshed; everything else in the file stays yours |

Existing files are never overwritten on `init`: a framework file that already exists with different content gets an `.aios-new` sibling. An npm script name that already exists (for example `check`) is installed as `aios:check`.

## Update

```bash
npx vectora-os/kit update        # from the latest framework version
npx vectora-os/kit status        # installed version, files you changed, pending .aios-new merges
```

`.aios/lock.json` records the installed version and a hash of every framework file as installed. On update, for each framework file:

| Your file | New framework version | Result |
| --- | --- | --- |
| unchanged | changed | replaced |
| changed by you | unchanged | kept |
| changed by you | changed | kept; new version in `<file>.aios-new` to merge by hand |
| deleted by you | any | stays deleted |
| unchanged | removed from the framework | deleted |

Merge `.aios-new` files with your editor or an agent (`skill-engineer` for skills, `agent-engineer` for agents), delete them, then run `npm run catalog && npm run setup:ai && npm run check`.

## Project configuration (`.aios.yml`)

The single file that tells the organization about the project. Agents receive it as a **Project context** section; the runtime, gates and generators read it.

```yaml
version: 1

project:
  name: qorvanta
  type: game-platform            # free text: web-app, service, game, ai-product, library, …
  description: Multiplayer game platform with a web storefront.

stack:                           # layers are free-form; values map to agents via stackAgents
  frontend:
    - angular
  backend:
    - nestjs
  database:
    - postgres

agents:
  profile: full                  # a file name in .agents/profiles/
  auto_stack: true               # add agents for the stack (e.g. angular → frontend-engineer)
  extra: []                      # more agents on top of the profile

memory:
  enabled: true                  # false: the runtime skips Project Brain context

quality:
  strict: true                   # gates run with --strict: "not configured" gates fail

runtimes:                        # which agent runtimes get generated files
  - claude
  - codex
```

Profile precedence: `--profile` flag → `AI_ORG_PROFILE` → `.aios.yml agents.profile` → the organization default (`core`). The stack mapping lives in `stackAgents` of `.agents/org.config.json`.

## Profiles

Profiles are files in `.agents/profiles/<name>.json` (`tiers`, `departments`, `agents`, `exclude`). Shipped profiles:

| Profile | For |
| --- | --- |
| `core` | One generalist per zone (default) |
| `solo-dev` | One developer: lean team, minimal context |
| `startup` | Small product team moving fast |
| `web-product` | Web stack specialists |
| `ai-product` | AI features, retrieval, MCP, ML |
| `ai-company` | AI-native company: AI engineering plus model and search decisions |
| `game-dev` | Gameplay, performance, compatibility, engine decisions |
| `fintech` | Security department, data integrity, compliance, strict release control |
| `platform` | Infrastructure department |
| `enterprise` | Architecture, security, review, operations and delivery departments |
| `full` | Everything |

Add your own by creating a file in `.agents/profiles/`; `npm run agents:check` validates that its agents and departments exist. Rationale — [ADR 0002](framework/adr/0002-activation-profiles.md).

## Runtimes

| `runtimes` value | Generated | Notes |
| --- | --- | --- |
| `claude` | `.claude/agents/*.md`, `.claude/skills/*` links | Subagents; read-only agents lose edit tools |
| `codex` | `.codex/agents/*.toml` | Codex also reads `AGENTS.md` |
| `opencode` | `.opencode/agent/*.md` | Subagents; read-only agents get `write`/`edit` disabled; OpenCode also reads `AGENTS.md` |
| `cursor` | `.cursor/rules/aios.mdc` | One always-on rule: operating rules, project context, agent roster |
| `windsurf` | `.windsurf/rules/aios.md` | One always-on rule |
| `copilot` | `.github/copilot-instructions.md` | Written only if absent or previously generated |

Generated files carry a marker; regeneration never deletes files without it. Support status per runtime — [compatibility](compatibility.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup:ai [-- --profile <name>]` | Generate runtime files and link skills for the active profile |
| `npm run check` | Pre-merge quality gates |
| `npm run gates -- --stage pre-release [--strict] [--list]` | Release gates |
| `npm run check:docs` | Links and anchors, agents and skills schema, catalog freshness |
| `npm run check:framework` | Framework structure and self-containment |
| `npm run agents:sync` / `agents:check` | Validate all agents and skills; generate runtime files |
| `npm run catalog` / `catalog:check` | Regenerate / verify `docs/catalog/` |
| `npm run brain -- query "<text>"` | Search Project Brain; also `new`, `check`, `stats` |
| `npm run org -- start "<task>"` | Runtime: route, plan and start a tracked run; also `route`, `next`, `dispatch`, `complete`, `approve`, `review`, `evaluate` ([runtime](../runtime/README.md)) |
| `npm run council -- tally <dir> --council <name>` | Consensus record from council positions |
| `npm run evals` | Validate eval cases and quality suites |
| `npm run new -- agent\|skill\|adr\|rfc …` | Scaffold artifacts to their standards |

## Uninstall

Delete the managed directories listed above, the Vectora Kit blocks (between the `aios` markers) and `.aios/`. Seed files are yours to keep.
