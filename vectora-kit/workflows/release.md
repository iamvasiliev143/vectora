# Workflow: Release

## Purpose

Ship a verified release with a council recommendation and a human decision.

## Trigger

Release calendar date or an owner request.

Keywords: release, ship, deploy, go live, version, changelog, release notes, go/no-go.

## Actors

- `release-manager` — release record and go/no-go package
- `devops-engineer` — artifacts and deployment mechanics
- `release-validator` — independent validation
- `sre` — error budget and monitoring
- `qa-engineer` — release test evidence
- `council-facilitator` — Release Council
- Human owners — go/no-go and execution

## Inputs

- Merged changes since last release, gate results, SLO status.

## Sequence

```mermaid
flowchart LR
  S1["1. Assemble candidate and version"]
  subgraph P2[parallel]
    S2["2. Build artifacts, rollback plan"]
    S3["3. Release testing"]
    S4["4. Error budget and monitoring check"]
  end
  S5["5. Validate checklist"]
  S6["6. Release Council"]
  S7["7. Deploy via pipeline"]
  S8["8. Verify and record"]
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S2 --> S5
  S3 --> S5
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `release-manager` | Assemble candidate and version | `vectora-kit/templates/release-record.md` | — |
| 2 (A) | `devops-engineer` | Build artifacts, rollback plan | artifacts + digests | — |
| 3 (A) | `qa-engineer` | Release testing | test report | — |
| 4 (A) | `sre` | Error budget and monitoring check | SLO status | — |
| 5 | `release-validator` | Validate checklist | `vectora-kit/checklists/release-review.md` | `npm run gates -- --stage pre-release` |
| 6 | `council-facilitator` | Release Council | council record | Human go/no-go |
| 7 | human release owner | Deploy via pipeline | deployment | — |
| 8 | `release-manager` | Verify and record | release notes, brain release entry | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Artifacts, release testing and SLO checks run in parallel (group A).

## Checkpoints

- Version per SemVer.
- Rollback plan tested.
- Notes published by a human.

## Quality gates

- `npm run gates -- --stage pre-release`
- `vectora-kit/checklists/release-review.md`

## Escalation

- Failing required gate → Release Council (waiver only by human).
- Exhausted error budget → freeze per SLO policy.

## Outputs and artifacts

- Release record, notes, council record, Project Brain release entry.
