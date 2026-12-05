# 0015. Vectora Kit's own files are named after Vectora Kit

Status: accepted
Date: 2026-12-04
Deciders: repository owner (names and scope agreed on 2026-12-04); council: not convened (a naming decision, no change to behaviour or trust boundaries)
Refines: [0008](0008-installer-and-project-config.md)
Refined by: [0016](0016-framework-folders-in-vectora-kit.md)

## Context

Vectora Kit puts files and names into a project: its configuration, the install lock, block markers in shared files, pending merges, npm scripts, generated rule files and an environment variable. A person who opens a project should see which tool each of them belongs to.

Two more questions come with the names: where the files live, and who owns each of them.

## Options

1. **Generic short names** (for example a hidden `.kit/` folder). Short, but the files do not say which tool they belong to, and agents searching with `ripgrep` skip hidden folders by default.
2. **Everything in one folder** (`vectora-kit/config.yml`, `vectora-kit/lock.json`). One place, but the folder mixes a file the project edits with files only the installer writes, so the rule becomes "do not touch the folder, except this one file".
3. **Named after Vectora Kit, split by owner.** The project configuration is a single file at the root, `vectora-kit.yml`, owned by the project. Files written only by Vectora Kit go into a visible `vectora-kit/` folder.

## Decision

Option 3.

| Name | Owner |
| --- | --- |
| `vectora-kit.yml` | project |
| `vectora-kit/lock.json` | Vectora Kit (installer) |
| `vectora-kit/manifest.json` (framework source only) | Vectora Kit |
| `vectora-kit:start` … `vectora-kit:end` (`<!-- … -->` in Markdown, `# …` in `.gitignore`) | Vectora Kit block in a shared file |
| `<file>.vectora-new` | project, until merged |
| npm script `vectora:<name>` when the project already uses `<name>` | Vectora Kit |
| `.cursor/rules/vectora-kit.mdc`, `.windsurf/rules/vectora-kit.md` | generated |
| `VECTORA_PROFILE` | the person running the command |

The names live in one module, [kit-files.mjs](../../../scripts/lib/kit-files.mjs).

## Consequences

- Every file Vectora Kit adds to a project says whose it is: the project edits `vectora-kit.yml`, and the `vectora-kit/` folder belongs to Vectora Kit.
- Reversal: the names are constants in one module.
