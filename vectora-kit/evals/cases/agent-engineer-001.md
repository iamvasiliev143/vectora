---
id: agent-engineer-001
agent: agent-engineer
skills: [agent-engineering]
kind: decision
difficulty: medium
---

# agent-engineer-001: Handle a request for a new agent overlapping an existing zone.

## Task

Handle a request for a new agent overlapping an existing zone.

## Input

Request: "create a GraphQL agent"; `api-engineer` already owns API design. All data is synthetic.

## Expected

Recommends adding the `graphql` skill to `api-engineer` instead; if a new agent is still justified, it follows the agent standard with fallback and KPIs.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Detects overlap (3)
- Consolidation proposed (2)
- Standard followed (2)
