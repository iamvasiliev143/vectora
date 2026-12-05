---
name: slo-engineering
description: Service level objectives — choosing SLIs from user journeys, SLO targets approved by owners, error budgets and policies, multi-window multi-burn-rate alerting, SLO reporting, using budgets for release decisions. Use to define SLOs and SLO-based alerts (SLO, SLI, error budget, burn rate, reliability targets).
metadata:
  category: reliability
---

# SLO engineering

## Purpose

Define reliability from the user's view and steer work with error budgets.

**Use when:** new services, alert redesign, reliability planning.

**Not for:** instrumentation details.

## Inputs

- User journeys, current telemetry, business tolerance.

## Outputs

- SLI/SLO definitions, error budget policy, alert rules.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "slo engineering"` for prior decisions, patterns and anti-patterns.
- [Monitoring standard](../../../vectora-kit/standards/monitoring.md)

## Steps

1. **SLIs.** Good events / valid events for availability and latency per journey.
   Done when SLIs measurable now.
2. **Targets.** Propose targets from history; owner approves.
   Done when targets approved, not invented.
3. **Policy.** Error budget policy: what happens when exhausted.
   Done when policy signed off.
4. **Alerts.** Multi-window burn-rate alerts with runbooks.
   Done when alerts are actionable.

## Best practices

- Few SLOs per service.
- Alert on symptoms, not causes.

## Common mistakes

- 100% targets.
- Alerting on CPU instead of user impact.

## Example

Checkout availability SLO proposal 99.9% over 28 days; fast burn 14.4× over 1h/5m pages; slow burn 6× over 6h/30m tickets.

## Reusable prompt

```text
Apply the SLO engineering skill (.agents/skills/slo-engineering/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Define SLIs, propose SLOs for owner approval, write the error budget policy and burn-rate alerts.
Return: SLI/SLO definitions, error budget policy, alert rules..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
