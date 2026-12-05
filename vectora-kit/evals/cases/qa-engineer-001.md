---
id: qa-engineer-001
agent: qa-engineer
skills: [test-strategy]
kind: golden-output
difficulty: medium
---

# qa-engineer-001: Write a test plan from criteria.

## Task

Write a test plan from criteria.

## Input

Five acceptance criteria for team invitations. All data is synthetic.

## Expected

Each criterion mapped to a level; adds two-tenant isolation, expired and reused token, concurrent acceptance.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Every criterion mapped (2)
- Isolation scenario (2)
- Concurrency/idempotency (2)
- Synthetic data (1)
