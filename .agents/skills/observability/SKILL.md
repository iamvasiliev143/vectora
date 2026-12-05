---
name: observability
description: Observability with OpenTelemetry — structured logs with correlation ids, metrics (RED/USE) with bounded cardinality, distributed tracing and context propagation across HTTP and messaging, sampling, dashboards, PII-safe telemetry, telemetry pipelines and cost. Use to instrument services or design telemetry (observability, OpenTelemetry, logging, metrics, tracing, dashboards).
metadata:
  category: observability
---

# Observability

## Purpose

Answer "what is happening and why" from correlated telemetry without new code.

**Use when:** instrumenting services or designing dashboards.

**Not for:** setting SLO targets (`slo-engineering`).

## Inputs

- Services, key flows, standards.

## Outputs

- Instrumentation, dashboards, telemetry coverage report.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "observability"` for prior decisions, patterns and anti-patterns.
- [Observability standard](../../../vectora-kit/standards/observability.md)
- [Logging standard](../../../vectora-kit/standards/logging.md)
- [Tracing standard](../../../vectora-kit/standards/tracing.md)
- [Monitoring standard](../../../vectora-kit/standards/monitoring.md)

## Steps

1. **Signals.** RED metrics for services, USE for resources, business metrics for key flows.
   Done when every key flow has signals.
2. **Correlate.** Trace context propagated through HTTP and messages; trace ids in logs.
   Done when one trace spans the flow.
3. **Control.** Cardinality budgets; sampling strategy; PII scrubbing in the collector.
   Done when no PII in telemetry.
4. **Visualize.** Dashboards per service tied to SLOs.
   Done when dashboards answer the runbook questions.

## Best practices

- Semantic conventions for attribute names.
- Log events, not prose.

## Common mistakes

- User ids as metric labels.
- Logging request bodies.

## Example

Checkout traced from web to payment provider; span attributes per OTel conventions; p95 by route on the dashboard.

## Reusable prompt

```text
Apply the Observability skill (.agents/skills/observability/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Instrument the flows with correlated logs, metrics and traces, with cardinality and PII controls, and define dashboards.
Return: Instrumentation, dashboards, telemetry coverage report..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
