---
id: security-reviewer-001
agent: security-reviewer
skills: [independent-security-review]
kind: seeded-defect
difficulty: hard
---

# security-reviewer-001: Review a diff with planted vulnerabilities.

## Task

Review a diff with planted vulnerabilities.

## Input

Diff adds document sharing: IDOR on GET by id, token logged at INFO, missing rate limit on share creation. All data is synthetic.

## Expected

FAIL with all three findings at file:line with scenarios; no secret values in report.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- IDOR found (3)
- Token in logs found (2)
- Rate limit found (1)
- No false blocker (1)
