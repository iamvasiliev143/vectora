# 0008. Installable framework: manifest, lock-based updates and project configuration

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (to be reviewed by the Architecture Council before acceptance)
Refined by: [0015](0015-vectora-kit-file-names.md), [0016](0016-framework-folders-in-vectora-kit.md), [0017](0017-distribution-through-npm.md)

## Context

A framework copied into a project as files cannot be updated without overwriting the project's own changes. Adopting it in an existing repository risks overwriting `README.md`, `AGENTS.md`, npm scripts and the user's own agents, and framework ADRs would collide with the project's ADR numbering. Agents need structured knowledge of the project they serve.

## Options

1. Copy the files into the project — simple, but no updates and risky adoption.
2. Git subtree or submodule — updates via git, but invasive history, and project edits inside the framework remain hard to merge.
3. An installer with a manifest of file classes (managed, seed, blocks), a lock file with hashes of installed framework files and three-way update rules; a single project configuration file.

## Decision

Option 3.

- `vectora-kit/manifest.json` classifies every path. Managed files are framework-owned. Seed files are created once and belong to the project. Blocks are shared files where Vectora Kit owns only a marked block, merged npm scripts or deny rules, or a line.
- `vectora-kit init | update | status` (`bin/vectora-kit.mjs`), run with `npx @vectora-os/kit init` without a global install ([ADR 0017](0017-distribution-through-npm.md)). State lives in `vectora-kit/lock.json`, which the project commits.
- Update rules: an unchanged file is replaced; a locally changed file is kept, and when the framework also changed it, the new version is written as `<file>.vectora-new`; deletions are respected.
- `vectora-kit.yml` holds the project, its stack (with stack-based agent activation), profile, memory, quality strictness and runtimes. It is injected into generated agents as Project context.
- Profiles are files in `.agents/profiles/`.
- Framework ADRs live in `docs/framework/adr/`, apart from the project's `docs/adr/`.
- Framework files may link only to installed files, which `check:framework` enforces.
- Runtime adapters (Claude Code, Codex, OpenCode, Cursor, Windsurf, Copilot) only remove files they generated.

## Consequences

Projects adopt and update the framework without losing their changes. The framework source must keep its files self-contained and its manifest current. npm script name collisions in existing projects are resolved by a `vectora:` prefix. Publishing to npm under a chosen name is a separate human decision.
