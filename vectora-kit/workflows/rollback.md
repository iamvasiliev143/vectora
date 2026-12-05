# Workflow: Rollback

## Purpose

Return to the last good version quickly and safely when a release misbehaves.

## Trigger

SLO breach, failed verification, or incident linked to a release.

Keywords: rollback, roll back, revert release, undo deploy, previous version.

## Actors

- `incident-commander` — coordination
- `release-manager` — identifies last good version
- `devops-engineer` — rollback mechanics
- `database-engineer` — schema compatibility check
- Human owners — decide and execute

## Inputs

- Release record of the bad and last good versions.

## Sequence

```mermaid
flowchart LR
  S1["1. Identify last good version"]
  subgraph P2[parallel]
    S2["2. Check schema compatibility"]
    S3["3. Prepare rollback steps"]
  end
  S4["4. Execute rollback"]
  S5["5. Verify recovery"]
  S6["6. Record and plan fix-forward"]
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> S5
  S5 --> S6
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `release-manager` | Identify last good version | version + digest | — |
| 2 (A) | `database-engineer` | Check schema compatibility | go / blocked | — |
| 3 (A) | `devops-engineer` | Prepare rollback steps | commands for human | — |
| 4 | human on call | Execute rollback | action log | Human decision |
| 5 | `incident-commander` | Verify recovery | SLIs | — |
| 6 | `release-manager` | Record and plan fix-forward | release record update | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Schema check and rollback preparation in parallel (group A).

## Checkpoints

- What rollback does not undo (data written by new version) is stated.

## Quality gates

- `vectora-kit/playbooks/rollback.md` followed.

## Escalation

- Rollback blocked by schema → feature-flag off or forward fix via [hotfix](hotfix.md).

## Outputs and artifacts

- Rollback log, updated release record, postmortem action.
