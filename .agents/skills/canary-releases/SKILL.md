---
name: canary-releases
description: Canary and progressive delivery — traffic splitting, canary analysis against baseline on SLIs, step schedules, automatic rollback, cohort selection, metrics needed, tooling (Argo Rollouts, Flagger, service mesh). Use for gradual, metric-gated rollouts (canary, progressive delivery, traffic splitting, automated rollback).
metadata:
  category: delivery
---

# Canary releases

## Purpose

Expose changes to small traffic slices and promote only on evidence.

**Use when:** high-traffic services with good telemetry.

**Not for:** low-traffic services where signals are noise.

## Inputs

- SLIs, traffic volume, rollout tooling.

## Outputs

- Rollout steps, analysis criteria, rollback triggers.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "canary releases"` for prior decisions, patterns and anti-patterns.
- [Observability standard](../../../vectora-kit/standards/observability.md)

## Steps

1. **Signals.** Pick SLIs and compare canary vs baseline.
   Done when signals statistically meaningful at the slice size.
2. **Steps.** e.g., 1% → 5% → 25% → 100% with soak times.
   Done when schedule fits traffic.
3. **Automate.** Automatic rollback on breach.
   Done when rollback tested.
4. **Record.** Store analysis results with the release record.
   Done when evidence kept.

## Best practices

- Compare against a baseline, not absolute thresholds only.
- Sticky cohorts to avoid flapping users.

## Common mistakes

- Canary without metrics.
- Too short soak times.

## Example

Argo Rollouts: 5%/15 min, 25%/30 min; abort if 5xx ratio > baseline + 0.5pp.

## Reusable prompt

```text
Apply the Canary releases skill (.agents/skills/canary-releases/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Design the canary steps, analysis criteria against baseline and automatic rollback.
Return: Rollout steps, analysis criteria, rollback triggers..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
