---
name: load-testing
description: Load testing — workload models from production shapes, load/stress/soak/spike tests, open vs closed models, think time, data at scale, environment parity, coordinated omission, result analysis against budgets, tools (k6, Gatling, JMeter, Locust). Use to plan or run load tests (load test, stress, soak, spike, k6, Gatling).
metadata:
  category: performance
---

# Load testing

## Purpose

Find limits and verify budgets under realistic load.

**Use when:** before peaks, launches, after performance changes.

**Not for:** production load without a human decision.

## Inputs

- Approved budgets, workload model, environment.

## Outputs

- Load test scripts and report.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "load testing"` for prior decisions, patterns and anti-patterns.
- [Performance standard](../../../vectora-kit/standards/performance.md)
- [Performance report template](../../../vectora-kit/templates/performance-report.md)

## Steps

1. **Model.** Operation mix, arrival rate (open model), data distribution.
   Done when model sourced from real shapes.
2. **Environment.** Parity notes; isolated from shared systems.
   Done when differences documented.
3. **Run.** Ramp, steady state, soak/spike as needed; repeat runs.
   Done when raw results saved.
4. **Analyse.** Tails, errors, saturation; first bottleneck.
   Done when result vs budget stated.

## Best practices

- Open-model load for user traffic.
- Watch dependency saturation, not just the target.

## Common mistakes

- Closed-model tests hiding latency (coordinated omission).
- Tiny datasets.

## Example

k6 open model at 2× peak; p99 breached at 2.3× due to DB pool; report with raw data.

## Reusable prompt

```text
Apply the Load testing skill (.agents/skills/load-testing/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Build the workload model, run the load test with repeats and report against approved budgets.
Return: Load test scripts and report..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
