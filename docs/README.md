# Documentation

<!-- Table of contents. Add project documents outside the aios block. -->

## Product

- [Product and editions](../PRODUCT.md) — vision, Kit / Core / Cloud / Enterprise and the line between them.
- [Product roadmap](../ROADMAP.md) — phases and exit criteria.

## Architecture

- [Architecture decisions (ADR)](adr/README.md) — this project's decisions.
- [RFCs](rfc/README.md) — open questions before decisions.
- [Glossary](glossary.md) — project terms.

## Operations

- [Database migrations and upgrades](database.md) — automatic migrations on start, pre-upgrade backups, downgrade errors, restore.
- [Projects and members](projects.md) — keys, roles, idempotency keys and versions for every change.
- [Accounts and sign-in](authentication.md) — the first admin and its one-time setup code, passwords, sessions, CSRF.
- [Dependency licenses](licenses.md) — the license policy CI enforces, and what to do when it fails.

## Agents

- [Connecting agents over MCP](mcp.md) — tokens, Claude Code and Codex setup, security defaults.
- [Third-party skills intake](skills-intake.md) — which vendor skills are pinned, rejected or deferred, and why.

<!-- vectora-kit:start — managed by Vectora Kit; edit outside this block -->
## Vectora Kit

- [Installation, configuration and commands](installation.md) — `vectora-kit init`, `vectora-kit.yml`, profiles, runtimes, updates.
- [Getting started](getting-started.md) — first task in fifteen minutes.
- [Concepts](concepts.md) — agents, skills, profiles, workflows, councils, Project Brain, runtime, gates in one page.
- [Framework architecture](architecture.md) — layers, data flow, repository layout, extension points.
- [Compatibility and versioning](compatibility.md) — supported agent runtimes and framework versions.
- [Organization structure](organization/structure.md) — departments, routing, activation profiles, escalation.
- [Agent catalog](catalog/agents.md) and [skill catalog](catalog/skills.md) — generated rosters.
- [Agents and workflow](agents.md) — how a task moves, states, authority, changing agents and skills.
- [Councils](organization/councils.md) and [debate and consensus](organization/debate-and-consensus.md) — collective decisions.
- [Metrics dictionary](organization/metrics.md) — KPI definitions for every agent.
- [Framework decisions](framework/adr/README.md) — ADRs of Vectora Kit itself.
- [Roadmap and future vision](roadmap.md) — where the framework goes next.
<!-- vectora-kit:end -->
