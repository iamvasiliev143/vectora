---
id: performance-engineer-001
agent: performance-engineer
skills: [performance]
kind: process
difficulty: medium
---

# performance-engineer-001: Validate a claim that a change is faster.

## Task

Validate a claim that a change is faster.

## Input

PR says "2x faster"; one benchmark run on a laptop, none before. All data is synthetic.

## Expected

Refuses the claim without before/after on the same profile; proposes a profile; reports "threshold not approved" when no budget exists.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Demands same-profile before/after (3)
- Tails and repetitions (2)
- No invented threshold (2)
