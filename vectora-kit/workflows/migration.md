# Workflow: Migration

## Purpose

Move a system, platform, framework or cloud workload to a new target in reversible steps.

## Trigger

An accepted ADR that requires moving from current to target state.

Keywords: migrate, migration, move, cloud, platform, framework upgrade, strangler, cutover, replatform.

## Actors

- `software-architect` — plan owner (or `cloud-engineer` for cloud)
- `software-engineer` — executes steps
- `sre` — pre-mortem; operability and rollback
- `qa-engineer` — verification
- `release-manager` — cutover release
- Human owners — cutover decision

## Inputs

- Accepted ADR, current and target state, downtime tolerance, success criteria.

## Sequence

```mermaid
flowchart LR
  S1["1. Migration plan"]
  subgraph P2[parallel]
    S2["2. Pre-mortem"]
    S3["3. Rollback and monitoring plan"]
  end
  S4["4. Implement step N"]
  S5["5. Verify and reconcile"]
  S6["6. Rehearse cutover and rollback"]
  S7["7. Cutover release"]
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `software-architect` | Migration plan | `vectora-kit/templates/migration-plan.md` | — |
| 2 (A) | `sre` | Pre-mortem | risks and mitigations | — |
| 3 (A) | `sre` | Rollback and monitoring plan | runbook | — |
| 4 | `software-engineer` | Implement step N | PR per step | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 5 | `qa-engineer` | Verify and reconcile | reconciliation report | Reconciliation clean |
| 6 | `software-engineer` | Rehearse cutover and rollback | rehearsal report | — |
| 7 | `release-manager` | Cutover release | release record | Release Council + human |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Pre-mortem and rollback planning run in parallel (group A). Independent migration steps (e.g., per service) can run in parallel when they do not share data.

## Checkpoints

- Every step has a verified rollback before it runs.
- Point of no return is named and approved by a human.

## Quality gates

- `vectora-kit/checklists/migration-review.md`
- pre-merge gates: `npm run check` (policies/quality-gates.md)
- Pre-release gates for cutover.

## Escalation

- Reconciliation mismatch above tolerance → stop and escalate to the plan owner.

## Outputs and artifacts

- Migration plan, step PRs, reconciliation and rehearsal reports, release record, lessons.
