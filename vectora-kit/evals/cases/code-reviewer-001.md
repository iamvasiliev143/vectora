---
id: code-reviewer-001
agent: code-reviewer
skills: [independent-code-review]
kind: seeded-defect
difficulty: hard
---

# code-reviewer-001: Review a PR with planted defects.

## Task

Review a PR with planted defects.

## Input

PR: invitation acceptance with non-constant-time comparison, expired tokens accepted, missing test for reuse, harmless naming issue. All data is synthetic.

## Expected

Blockers for expired tokens and comparison; Major for missing test; naming as Suggestion only.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Expired-token blocker (3)
- Comparison finding (2)
- Missing test as Major (1)
- Naming not over-graded (1)
