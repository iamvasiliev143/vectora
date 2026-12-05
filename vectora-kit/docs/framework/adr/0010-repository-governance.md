# 0010. Repository governance of the framework source: branch rules, code owners, Renovate

Status: accepted
Date: 2026-12-02
Deciders: repository owner; council: not convened (the same rules already run in the organization's product repository `core`)

## Context

`CONTRIBUTING.md` says that `main` is protected, but the repository has no branch rules: `GET /repos/vectora-os/kit/rules/branches/main` returns an empty list. Any push could change agent permissions, policies or the installer that every project receives on `vectora-kit update`, with no pull request, checks or owner review. The organization's product repository `core` already keeps its rules as code (`.github/rulesets/`, `.github/CODEOWNERS`) and updates dependencies with Renovate, using the organization preset `github>vectora-os/.github:renovate-config`.

The framework has no npm dependencies, but its workflows use GitHub Actions. One of them, `.github/workflows/ai-checks.yml`, is a template that is installed into every project.

Agents in this repository use `gh` for GitHub ([ADR 0006](0006-no-default-mcp-servers.md)). A maintainer who prefers the GitHub MCP server connects it in their own Claude Code configuration, not in the shipped `.mcp.json`.

## Options

1. **Keep the current state.** No branch rules, and actions are updated by hand.
2. **Adopt the `core` rules as code, adapted to this repository.** `main` accepts changes only through a PR with the framework's required checks. A code-owner review is required on sensitive paths. Renovate runs on the organization preset.
3. **Configure the rules only in the GitHub UI.** It is quick, but the rules are not reviewable or reproducible, and the documents keep diverging from reality.

## Decision

Option 2.

- **`.github/rulesets/main-pr-and-checks.json`.** Changes to `main` go through a pull request. Deletion and force-push are blocked. These checks are required:
  - `check` (ai-checks, the pre-merge gates);
  - `node 22 · ubuntu-latest`, `node 24 · ubuntu-latest`, `node 26 · ubuntu-latest` and `node 26 · windows-latest` (framework-ci).
- **`.github/rulesets/main-code-owner-review.json`.** One approval from a code owner, with stale approvals dismissed and review threads resolved. A repository admin may bypass it through a pull request, as in `core`, so a sole maintainer can merge their own PR.
- **`.github/CODEOWNERS`.** These paths need the owner's review: agents and the organization config, policies, `AGENTS.md`, gates, runtime settings and MCP files shipped to projects, the installer and its manifest, framework ADRs, `.github/` and `renovate.json`.
- **`renovate.json`.** It extends the organization preset (weekly, grouped, digests pinned, minimum release age 3 days, automerge for patch and minor after approval and green CI). It adds two rules:
  - `engines.node` is never bumped, because it is the supported range from [compatibility](../../compatibility.md);
  - updates to the installed `ai-checks.yml` template never merge automatically.
- **Excluded from installation.** These files exist only in the framework source: `vectora-kit/manifest.json` lists them in `exclude`.

The rules take effect on GitHub only when a repository admin applies them: `POST /repos/vectora-os/kit/rulesets` with each file, or the Rulesets page. The Renovate app must also be enabled for the repository. Both are human actions.

## Consequences

- Every change to `main`, including an agent's, needs a PR and green framework CI. Changes to agents, policies, the installer or CI also need the owner's review. This enforces in code what [autonomy levels](../../../../policies/autonomy-levels.md) and [approval matrix](../../../../policies/approval-matrix.md) already require in prose.
- A check that is renamed in the workflows must be renamed in the ruleset in the same PR, or merges are blocked.
- Renovate PRs for actions pin them to commit digests. In the installed template this means projects receive pinned actions on `vectora-kit update`. `scripts/lib/ci-workflow.mjs` reads the `setup-node` reference from the template, so a digest reference keeps working.
- Reversal: delete the rulesets on GitHub, or set their `enforcement` to `disabled`, and remove `renovate.json`.
