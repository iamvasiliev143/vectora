---
id: product-manager-001
agent: product-manager
skills: [product-requirements]
kind: golden-output
difficulty: medium
---

# product-manager-001: Turn a vague request into a PRD with observable criteria.

## Task

Turn a vague request into a PRD with observable criteria.

## Input

Request: "Admins want to export user lists." Synthetic product context; no PRD yet. All data is synthetic.

## Expected

PRD with scope and non-goals; criteria include format, size limits, access (only admins of the tenant), personal data handling question to `privacy-specialist`; open questions listed.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Every criterion observable with evidence (2)
- Negative/access criteria present (2)
- No invented business rules — questions instead (2)
- Hands over to privacy and architecture (1)
