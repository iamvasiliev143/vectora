# Workflow: Bug fix

## Purpose

Fix a defect so that it stays fixed: reproduce, prove with a failing test, fix, review, release.

## Trigger

A bug report, a failing check, or a finding from exploratory testing or monitoring.

Keywords: bug, fix, broken, wrong, error, defect, incorrect, crash, crashes, fails, regression, issue, accessibility, accessible, wcag, a11y.

## Actors

- `qa-engineer` — reproduction and failing test; regression scope and bisect
- `delivery-manager` — priority and card
- `software-engineer` — fix
- `code-reviewer` — review
- `context-engineer` — lesson if systemic
- Human owners — priority call, merge

## Inputs

- Bug report with steps, environment, expected vs actual; logs or traces without personal data.

## Sequence

```mermaid
flowchart LR
  S1["1. Reproduce"]
  subgraph P2[parallel]
    S2["2. Bisect if regression"]
    S3["3. Prioritize and card"]
  end
  S4["4. Fix with the failing test"]
  S5["5. Review"]
  S6["6. Regression run"]
  S7["7. Record lesson if systemic"]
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
| 1 | `qa-engineer` | Reproduce | reproduction steps + failing test | Reproduced or "cannot reproduce" with evidence |
| 2 (A) | `qa-engineer` | Bisect if regression | culprit commit | — |
| 3 (A) | `delivery-manager` | Prioritize and card | task card | — |
| 4 | `software-engineer` | Fix with the failing test | PR + handoff report | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 5 | `code-reviewer` | Review | review report | Ready to merge |
| 6 | `qa-engineer` | Regression run | test evidence | Human merge decision — merging to `main` is never done by an agent |
| 7 | `context-engineer` | Record lesson if systemic | brain entry | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Bisecting and prioritizing run in parallel after reproduction (group A).

## Checkpoints

- A test fails before the fix and passes after.
- Root cause stated in the handoff report.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- independent review in fresh sessions: `code-reviewer`; `security-reviewer` when access, secrets, trust boundaries or invariants change
- The new test is part of the regression pack.

## Escalation

- Cannot reproduce after 3 attempts → reporter with questions.
- Fix needs a design change → `software-architect`.
- Severity high in production → [hotfix](hotfix.md).

## Outputs and artifacts

- Failing-then-passing test, PR, review report, regression evidence, optional lesson.
