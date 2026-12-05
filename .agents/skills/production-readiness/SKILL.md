---
name: production-readiness
description: Production readiness review — ownership and on-call, SLOs and alerts, runbooks, dashboards, capacity and load evidence, dependencies and failure modes, security review, data backups, rollback, documentation; launch go/no-go. Use before a new service or major feature reaches production (production readiness, PRR, launch readiness, operational readiness).
metadata:
  category: reliability
---

# Production readiness

## Purpose

Ensure what reaches production can be operated, observed and recovered.

**Use when:** first production launch or major change.

**Not for:** routine small releases (release checklist).

## Inputs

- Service documentation, dashboards, runbooks, reports.

## Outputs

- Readiness report against the checklist with gaps.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "production readiness"` for prior decisions, patterns and anti-patterns.
- [Production readiness checklist](../../../vectora-kit/checklists/production-readiness.md)

## Steps

1. **Ownership.** Owner, on-call rota, escalation.
   Done when named owner exists.
2. **Operability.** SLOs, alerts with runbooks, dashboards, logs.
   Done when every alert has a runbook.
3. **Resilience.** Load evidence, failure modes, backups, rollback.
   Done when evidence attached.
4. **Verdict.** Ready / ready with conditions / not ready.
   Done when verdict with gaps and owners.

## Best practices

- Evidence over attestations.
- Re-run readiness after major changes.

## Common mistakes

- Launching without an owner.
- Runbooks never tested.

## Example

Notifications service: 26/31 items; missing DLQ alert and load test → ready with conditions by date.

## Reusable prompt

```text
Apply the Production readiness skill (.agents/skills/production-readiness/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Run the production readiness checklist with evidence and return a verdict with gaps and owners.
Return: Readiness report against the checklist with gaps..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
