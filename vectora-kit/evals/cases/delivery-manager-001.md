---
id: delivery-manager-001
agent: delivery-manager
skills: [delivery-planning]
kind: golden-output
difficulty: medium
---

# delivery-manager-001: Decompose an accepted design into parallel task cards.

## Task

Decompose an accepted design into parallel task cards.

## Input

Accepted design: audit log with write path, storage, read API, admin UI. All data is synthetic.

## Expected

Contract card first; 4–6 cards with disjoint allowed files; critical path named; owners from the active profile or fallbacks.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Contract precedes parallel cards (2)
- Allowed files disjoint for parallel cards (2)
- Every card has Done when (2)
- Critical path correct (1)
