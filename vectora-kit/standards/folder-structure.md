# Standard: Folder structure

## Scope

Repository layout and module structure.

## Rules

1. Framework directories are fixed: see [vectora-kit/docs/architecture.md](../docs/architecture.md#repository-layout); each has a README linking every file in it.
2. Product code is organized by feature/bounded context first, layer second (`src/billing/domain`, `src/billing/api`).
3. A module exposes a public entry point; other modules never import its internals.
4. Tests live next to the code they test (`*.test.ts`) or in a mirrored `tests/` tree — one convention per project, recorded in an ADR.
5. Generated files are not committed (`.claude/agents/`, `.codex/agents/`, `.claude/skills/`), except the catalog in `vectora-kit/docs/catalog/`, which is checked for freshness.

## Checks

- [ ] `npm run check:framework` passes.
- [ ] No cross-module deep imports.
