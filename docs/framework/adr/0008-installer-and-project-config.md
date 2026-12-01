# 0008. Installable framework: manifest, lock-based updates and project configuration

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (to be reviewed by the Architecture Council before acceptance)

## Context

The framework was a template: projects copied files and then could not take improvements without overwriting their own changes. Adopting it in an existing repository risked overwriting `README.md`, `AGENTS.md`, npm scripts and the user's own agents, and framework ADRs collided with the project's ADR numbering. Agents had no structured knowledge of the project they serve.

## Options

1. Keep copy-to-use — simple, but no updates and risky adoption.
2. Git subtree or submodule — updates via git, but invasive history, and project edits inside the framework remain hard to merge.
3. An installer with a manifest of file classes (managed, seed, blocks), a lock file with hashes of installed framework files and three-way update rules; a single project configuration file.

## Decision

Option 3.

- `aios.manifest.json` classifies every path. Managed files are framework-owned. Seed files are created once and belong to the project. Blocks are shared files where Vectora Kit owns only a marked block, merged npm scripts or deny rules, or a line.
- `vectora-kit init | update | status` (`bin/vectora-kit.mjs`), run straight from the GitHub repository with `npx vectora-os/kit init`; publishing to npm is optional and not required. State lives in `.aios/lock.json`, which the project commits.
- Update rules: an unchanged file is replaced; a locally changed file is kept, and when the framework also changed it, the new version is written as `<file>.aios-new`; deletions are respected.
- `.aios.yml` holds the project, its stack (with stack-based agent activation), profile, memory, quality strictness and runtimes. It is injected into generated agents as Project context.
- Profiles become files in `.agents/profiles/`.
- Framework ADRs move to `docs/framework/adr/`.
- Framework files may link only to installed files, which `check:framework` enforces.
- Runtime adapters (Claude Code, Codex, OpenCode, Cursor, Windsurf, Copilot) only remove files they generated.

## Consequences

Projects adopt and update the framework without losing their changes. The framework source must keep its files self-contained and its manifest current. npm script name collisions in existing projects are resolved by an `aios:` prefix. Publishing to npm under a chosen name is a separate human decision.
