# Workflow: Dependency upgrade

## Purpose

Keep dependencies current and safe with evidence that nothing broke.

## Trigger

Scheduled upgrade window, security advisory, or a needed feature in a newer version.

Keywords: upgrade, update dependencies, bump, outdated, vulnerable package, npm audit, renovate, dependabot.

## Actors

- `software-engineer` — plans and performs upgrades
- `security-reviewer` — risk review
- `security-engineer` — provenance for new packages
- `qa-engineer` — regression
- Human owners — merge

## Inputs

- Outdated/vulnerable dependency report, changelogs.

## Sequence

```mermaid
flowchart LR
  S1["1. Inventory and risk-rank"]
  S2["2. Upgrade batch with codemods"]
  subgraph P3[parallel]
    S3["3. Dependency review"]
    S4["4. Regression run"]
  end
  S5["5. Code review of adaptations"]
  S1 --> S2
  S2 --> S3
  S2 --> S4
  S3 --> S5
  S4 --> S5
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `software-engineer` | Inventory and risk-rank | upgrade plan | — |
| 2 | `software-engineer` | Upgrade batch with codemods | PR with changelog summary | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 3 (A) | `security-reviewer` | Dependency review | verdict per package | — |
| 4 (A) | `qa-engineer` | Regression run | test evidence | — |
| 5 | `code-reviewer` | Code review of adaptations | review report | Human merge decision — merging to `main` is never done by an agent |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Independent batches (minor/patch groups) can proceed in parallel; reviews and regression in parallel (group A).

## Checkpoints

- Major upgrades one at a time.
- Lockfile changes match manifest changes.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- Secret scan and dependency audit gates when configured.

## Escalation

- Breaking upgrade blocked → `software-architect` with options.
- Security advisory critical → prioritize as hotfix.

## Outputs and artifacts

- Upgrade PRs, dependency review, freshness report.
