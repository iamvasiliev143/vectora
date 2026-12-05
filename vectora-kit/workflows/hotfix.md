# Workflow: Hotfix

## Purpose

Ship an urgent fix for a production problem fast, without skipping independent review.

## Trigger

A production defect with high severity where rollback or a flag is not enough.

Keywords: hotfix, urgent fix, production bug, patch release, critical fix.

## Actors

- `incident-commander` — coordinates
- `software-engineer` — minimal fix
- `code-reviewer` — expedited independent review
- `release-manager` — emergency release
- Human owners — on-call approves and executes

## Inputs

- Incident record, reproduction or evidence, affected version.

## Sequence

```mermaid
flowchart LR
  S1["1. Confirm hotfix over rollback/flag"]
  S2["2. Minimal fix + failing test"]
  subgraph P3[parallel]
    S3["3. Expedited review"]
    S4["4. Security review if relevant"]
  end
  S5["5. Emergency release"]
  S6["6. Forward-port to main"]
  S1 --> S2
  S2 --> S3
  S2 --> S4
  S3 --> S5
  S4 --> S5
  S5 --> S6
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `incident-commander` | Confirm hotfix over rollback/flag | decision in incident record | On-call human agrees |
| 2 | `software-engineer` | Minimal fix + failing test | PR from release tag | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 3 (A) | `code-reviewer` | Expedited review | review report | — |
| 4 (A) | `security-reviewer` | Security review if relevant | security report | — |
| 5 | `release-manager` | Emergency release | release record | Release Council lightweight + human |
| 6 | `software-engineer` | Forward-port to main | PR to main | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Code and security reviews run in parallel (group A).

## Checkpoints

- Fix is minimal; no unrelated changes.
- Forward-port merged so the fix is not lost.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- Independent review is never skipped; it is expedited.

## Escalation

- Fix not ready within the agreed window → rollback or degrade instead.

## Outputs and artifacts

- Hotfix PR, review reports, release record, forward-port PR, postmortem action.
