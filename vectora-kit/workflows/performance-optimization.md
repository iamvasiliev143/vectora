# Workflow: Performance optimization

## Purpose

Improve speed or efficiency where it matters, proven by before/after measurements.

## Trigger

A budget breach, regression, user complaint or capacity concern.

Keywords: slow, performance, latency, speed up, optimize, p95, throughput, cpu, memory, bundle size.

## Actors

- `performance-engineer` — measure, profile, optimize; load tests
- `database-engineer` — query and schema work
- `performance-reviewer` — independent review
- Human owners — approve budgets

## Inputs

- Symptom, approved budget (or "threshold not approved"), load profile.

## Sequence

```mermaid
flowchart LR
  S1["1. Baseline on fixed profile"]
  S2["2. Profile and locate cost"]
  subgraph P3[parallel]
    S3["3. Query fixes if DB-bound"]
    S4["4. Code-level optimization"]
  end
  S5["5. After measurement / load test"]
  S6["6. Independent review"]
  S1 --> S2
  S2 --> S3
  S2 --> S4
  S3 --> S5
  S4 --> S5
  S5 --> S6
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `performance-engineer` | Baseline on fixed profile | before measurement | — |
| 2 | `performance-engineer` | Profile and locate cost | flame graph / plan / trace | — |
| 3 (A) | `database-engineer` | Query fixes if DB-bound | plans before/after | — |
| 4 (A) | `performance-engineer` | Code-level optimization | PR | — |
| 5 | `performance-engineer` | After measurement / load test | `vectora-kit/templates/performance-report.md` | Within budget |
| 6 | `performance-reviewer` | Independent review | review | pre-merge gates: `npm run check` (policies/quality-gates.md) |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Database and application optimizations run in parallel when they touch disjoint files (group A).

## Checkpoints

- Same profile and environment before and after.
- Tails (p95/p99) reported.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- Performance report attached; `vectora-kit/checklists/performance-review.md`.

## Escalation

- Budget unreachable without architecture change → [architecture change](architecture-change.md).

## Outputs and artifacts

- Performance report, PRs, Project Brain performance report entry.
