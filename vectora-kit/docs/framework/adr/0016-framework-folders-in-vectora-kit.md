# 0016. In a project, the folders Vectora Kit owns live in `vectora-kit/`

Status: accepted
Date: 2026-12-05
Deciders: repository owner (decided on 2026-12-05); council: not convened — the owner decided without one
Refines: [0008](0008-installer-and-project-config.md), [0015](0015-vectora-kit-file-names.md)

## Context

[ADR 0015](0015-vectora-kit-file-names.md) puts Vectora Kit's own files into a visible `vectora-kit/` folder. The framework also installs its folders (`workflows/`, `scripts/`, `templates/` and the rest). At the root of a project they would take thirteen top-level folders, several with names products already use (`scripts/`, `templates/`, `runtime/`, `docs/`, `evals/`). A folder collision mixes product and framework files without warning, and a person opening the repository cannot tell which folders belong to the product.

The problem exists in projects, not in the framework source, where the framework is the product.

## Options

1. **Install the folders at the project root.** The project root is crowded and collisions are possible.
2. **Put only the tooling under `vectora-kit/`** (`scripts/`, `runtime/`). Removes the most likely collisions, but leaves the root crowded.
3. **In a project, put every folder Vectora Kit owns under `vectora-kit/`; keep at the root what the project owns, extends or tunes.** Two ways to get there:
   - a. the same layout in the framework source: what is in the source is copied one to one;
   - b. the framework source keeps its folders at the root, and the installer maps the paths when it copies.
4. **Put everything under `vectora-kit/`,** including `.agents/` and `project-brain/`. Rejected for the reason ADR 0015 rejected one folder for all: the installer's folder would hold project knowledge and project skills.

## Decision

Option 3b.

In a project, a folder goes into `vectora-kit/` when Vectora Kit owns it; it stays at the root when the project owns, extends or is expected to tune it.

| Framework source | Installed project |
| --- | --- |
| `scripts/` | `vectora-kit/scripts/` |
| `runtime/` | `vectora-kit/runtime/` |
| `integrations/` | `vectora-kit/integrations/` |
| `templates/` | `vectora-kit/templates/` |
| `workflows/`, `playbooks/`, `checklists/`, `prompts/`, `standards/` | `vectora-kit/<same name>/` |
| `evals/` | `vectora-kit/evals/` |
| `docs/agents.md`, `architecture.md`, `compatibility.md`, `concepts.md`, `getting-started.md`, `installation.md`, `roadmap.md`, `docs/catalog/`, `docs/organization/`, `docs/framework/` | `vectora-kit/docs/` |

Stay at the root in both layouts: `.agents/` (canonical agents and skills, extended by the project — [ADR 0001](0001-ai-organization-architecture.md)), `project-brain/` (project knowledge), `policies/` (tuned by the project and approved by a human), the project's `docs/README.md`, `docs/glossary.md`, `docs/adr/`, `docs/rfc/`, and the files ADR 0015 names (`vectora-kit.yml`, the Vectora Kit blocks in `AGENTS.md`, `CLAUDE.md`, `package.json` and the rest).

How the two layouts stay consistent ([layout.mjs](../../../scripts/lib/layout.mjs)):

- The manifest keeps source paths. The installer writes each file at its installed path, and the lock records installed paths and the hashes of the files as written, so the update rules of ADR 0008 apply as they are.
- In Markdown, JSON, YAML and TOML files the installer recomputes relative links for the new places and rewrites root-relative paths to the folders under `vectora-kit/` (`templates/adr.md` → `vectora-kit/templates/adr.md`), including the npm scripts it adds and the Vectora Kit blocks. Only paths that exist in the framework source are rewritten. Third-party skills are copied byte for byte, because their folder hashes are checked. In decision records (framework ADRs) only links are adjusted.
- Scripts find the repository root and framework files in either layout (`findRoot`, `kitPath`); `check:framework` validates either layout.
- A source text that names one of these folders without meaning it (a skill's own `scripts` folder) is written without the slash; CONTRIBUTING says so.

Option 3a was not chosen: the problem exists only in projects, so the framework source keeps its layout.

## Consequences

- A project root holds `.agents/`, `policies/`, `project-brain/`, `docs/`, `vectora-kit/` and configuration files.
- The installer transforms files when it copies them; an error in the transformation is a broken link or path in every project. The installer tests install into an empty and an existing project and run all framework checks inside them.
- Paths in the framework source are written for the source layout; a path an agent reads in a project is the installed one.
- Reversal: option 3a (the same layout in the source) removes the transformation at the cost of moving the source folders; the installed layout does not change.
