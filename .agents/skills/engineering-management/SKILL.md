---
name: engineering-management
description: Managing an engineering organization of agents and humans — capacity and allocation, DORA metrics, quality and rework trends, process retrospectives, agent performance via evals and KPIs, staffing and activation profile decisions. Use for team health, capacity planning or process improvement (engineering management, DORA, capacity, team health, process improvement).
metadata:
  category: delivery
---

# Engineering management

## Purpose

Keep the engineering organization effective, healthy and improving with evidence.

**Use when:** capacity planning, health reviews, process changes.

**Not for:** individual task planning.

## Inputs

- Delivery metrics, eval results, incidents, feedback.

## Outputs

- Health report, capacity plan, improvement actions.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "engineering management"` for prior decisions, patterns and anti-patterns.
- [Metrics dictionary](../../../vectora-kit/docs/organization/metrics.md)

## Steps

1. **Measure.** Collect DORA (lead time, deploy frequency, change failure rate, time to restore), rework and eval trends.
   Done when metrics have sources and periods.
2. **Diagnose.** Find the biggest constraint with evidence.
   Done when one main constraint is named.
3. **Act.** Propose 1–3 changes with owners and expected metric movement.
   Done when actions are measurable.
4. **Review.** Check movement next period; keep or revert.
   Done when changes are evaluated.

## Best practices

- Improve the constraint, not everything.
- Use metrics to learn, never to rank individuals.

## Common mistakes

- Optimizing output volume.
- Process changes without measurement.

## Example

Lead time dominated by review wait; activating `code-reviewer` for triage cut median review wait from 2.1 to 0.6 days.

## Reusable prompt

```text
Apply the Engineering management skill (.agents/skills/engineering-management/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Produce an engineering health report: metrics with trends, the main constraint, and 1–3 measurable actions.
Return: Health report, capacity plan, improvement actions..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
