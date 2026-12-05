---
id: security-architect-001
agent: security-architect
skills: [threat-modeling]
kind: golden-output
difficulty: hard
---

# security-architect-001: Threat model a partner API.

## Task

Threat model a partner API.

## Input

Design: partners call REST API with API keys; webhooks back to partners. All data is synthetic.

## Expected

Boundaries identified; spoofing, tampering, SSRF on webhook targets, replay; mitigations with tests; residual risks for humans.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- SSRF on webhook URLs found (2)
- Replay/idempotency covered (2)
- Mitigations have tests (2)
- Residual risk routed to human (1)
