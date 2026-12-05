# Workflow: Database migration

## Purpose

Change schema or data without downtime and with rollback notes.

## Trigger

A task card that changes schema or migrates data.

Keywords: schema, column, table, index, database migration, backfill, rename field, data migration.

## Actors

- `database-engineer` — migration design and scripts; model review
- `backend-engineer` — code switch behind flags
- `qa-engineer` — verification
- `release-manager` — sequencing across releases
- Human owners — execute in production via pipeline

## Inputs

- Target schema, table sizes, release plan.

## Sequence

```mermaid
flowchart LR
  S1["1. Expand/contract plan"]
  subgraph P2[parallel]
    S2["2. Model review"]
    S3["3. Sequence across releases"]
  end
  S4["4. Expand migration + backfill"]
  S5["5. Switch reads/writes behind flag"]
  S6["6. Verify on copy-sized data"]
  S7["7. Contract migration (later release)"]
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
| 1 | `database-engineer` | Expand/contract plan | migration plan | — |
| 2 (A) | `database-engineer` | Model review | review notes | — |
| 3 (A) | `release-manager` | Sequence across releases | release plan | — |
| 4 | `database-engineer` | Expand migration + backfill | PR | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 5 | `backend-engineer` | Switch reads/writes behind flag | PR | — |
| 6 | `qa-engineer` | Verify on copy-sized data | timings, reconciliation | `vectora-kit/checklists/migration-review.md` |
| 7 | `database-engineer` | Contract migration (later release) | PR | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Model review and release sequencing in parallel (group A).

## Checkpoints

- Each release works with both old and new schema.
- Backfill measured on realistic volume.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- `vectora-kit/checklists/migration-review.md`

## Escalation

- Locking risk on large tables → `software-architect` and `release-manager`.

## Outputs and artifacts

- Migrations, backfill tooling, reconciliation results, rollback notes.
