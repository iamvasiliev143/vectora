# 0015. Vectora Kit's own files are named after Vectora Kit

Status: accepted
Date: 2026-12-04
Deciders: repository owner (the renaming and its scope were agreed on 2026-12-04); council: not convened (a naming change with a migration path, no change to behaviour or trust boundaries)
Refines: [0008](0008-installer-and-project-config.md)

## Context

The framework was named AI Engineering OS until 1.1. The files and names it puts into a project still carry the old short name "aios": `.aios.yml`, `.aios/lock.json`, `aios.manifest.json`, the `aios:start`/`aios:end` block markers, `<file>.aios-new`, the `aios:check` npm script, `.cursor/rules/aios.mdc`, `.windsurf/rules/aios.md` and the `AI_ORG_PROFILE` variable. A person who opens a project sees files that do not say which tool they belong to.

Two more questions come with the rename: where the files live, and who owns each of them.

## Options

1. **Keep the names.** No migration; the names stay unclear.
2. **Rename everything into one folder** (`vectora-kit/config.yml`, `vectora-kit/lock.json`). One place, but the folder mixes a file the project edits with files only the installer writes, so the rule becomes "do not touch the folder, except this one file".
3. **Rename, and split by owner.** The project configuration stays a single file at the root, `vectora-kit.yml`, owned by the project. Files written only by Vectora Kit go into a visible `vectora-kit/` folder. A hidden folder is not used, because `ripgrep`, which agents search with, skips hidden folders by default.

## Decision

Option 3, in version 3.0.

| Before 3.0 | From 3.0 | Owner |
| --- | --- | --- |
| `.aios.yml` | `vectora-kit.yml` | project |
| `.aios/lock.json` | `vectora-kit/lock.json` | Vectora Kit (installer) |
| `aios.manifest.json` (framework source only) | `vectora-kit/manifest.json` | Vectora Kit |
| `<!-- aios:start -->` … `<!-- aios:end -->`, `# aios:start` … `# aios:end` | `vectora-kit:start` … `vectora-kit:end` | Vectora Kit block in a shared file |
| `<file>.aios-new` | `<file>.vectora-new` | project, until merged |
| npm script `aios:<name>` | `vectora:<name>` | Vectora Kit |
| `.cursor/rules/aios.mdc`, `.windsurf/rules/aios.md` | `.cursor/rules/vectora-kit.mdc`, `.windsurf/rules/vectora-kit.md` | generated |
| `AI_ORG_PROFILE` | `VECTORA_PROFILE` | the person running the command |

The names live in one module, `scripts/lib/kit-files.mjs`.

Migration:

- `vectora-kit update` renames `.aios.yml`, moves the lock and removes the empty `.aios/` folder, replaces the old block markers, renames pending `.aios-new` files, and removes the npm scripts it had added under the old prefix if the project did not change them. `npm run setup:ai` removes the old generated rule files.
- For one major version (until 4.0), the scripts still read `.aios.yml`, `.aios/lock.json`, the old block markers and `AI_ORG_PROFILE`, with a warning that names the new name.

Moving all framework files (`.agents/`, `policies/`, `workflows/` and the rest) into `vectora-kit/` is a separate decision and is not part of this one.

## Consequences

- Breaking change to installed contracts (file locations, npm script names, an environment variable): major version 3.0, with a migration section in the changelog.
- A project that pins `AI_ORG_PROFILE` in CI, or calls `npm run aios:check`, must rename it; the warning and the changelog say so.
- Accepted ADRs keep the old names in their text; they describe the state when they were written.
- Reversal: the names are constants in one module; reading the old names stays possible until 4.0.
