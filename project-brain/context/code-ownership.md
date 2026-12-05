---
type: context
title: Code ownership
status: active
date: 2026-11-30
owner: context-engineer
tags: [ownership, codeowners, responsibility]
review_by: 2027-05-30
---

# Code ownership

## Summary

Who owns which code and which agent zone covers it. Human owners approve changes; agents work within allowed files of a task.

## Details

| Path | Human owner (role) | Agent zone | Reviewers |
| --- | --- | --- | --- |
| `packages/db/` (schema, migrations) | product owner | `database-engineer` | `code-reviewer`, `security-reviewer` |
| `packages/authz/`, tokens | product owner | `backend-engineer` | `code-reviewer`, `security-reviewer` |
| `packages/contracts/` (REST/MCP) | product owner | `api-engineer` | `code-reviewer` |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | product owner | any (via ADR) | `code-reviewer`, `security-reviewer` |
| `docs/adr/` | product owner | `software-architect` | `code-reviewer` |
| `.github/`, `.agents/`, `policies/`, `vectora-kit/scripts/`, `vectora-kit/lock.json`, `vectora-kit.yml`, `.mcp.json`, `.codex/`, `.claude/settings.json`, `AGENTS.md` | product owner | `devops-engineer`, `context-engineer` | `code-reviewer`, `security-reviewer` |

The human owners are mirrored in [`.github/CODEOWNERS`](../../.github/CODEOWNERS).

`main` is protected by two GitHub rulesets kept as code in [`.github/rulesets/`](../../.github/rulesets/) (import them in *Settings → Rules → Rulesets*; the agents' PAT has no Administration permission by design, VX-ADR-19):

- `main-pr-and-checks.json` — no bypass for anyone: changes only through a PR, no force-push or deletion, required checks `nx sync + build`, `secret-scan`, `Docker image + compose smoke`, `check`.
- `main-code-owner-review.json` — one approval and code owner review; repository admins may bypass it in a PR only. Reason: agents open PRs with the owner's own token, and GitHub does not let an author approve their own PR; the bypass is explicit and recorded in the PR. Required checks are not bypassable.

A renamed CI job must be renamed in the ruleset as well, or every PR is blocked waiting for a check that never reports.

## Sources

- [Agent catalog](../../vectora-kit/docs/catalog/agents.md)
