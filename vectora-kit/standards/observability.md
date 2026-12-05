# Standard: Observability

## Scope

The combination of logs, metrics and traces that makes a system diagnosable.

## Rules

1. Logs, metrics and traces are correlated by trace_id and resource attributes (service, version, environment).
2. New behaviour ships with its signals: a feature is not done until it is observable.
3. Telemetry passes through a collector that enforces PII scrubbing and cost limits.
4. Production readiness requires the signals needed by every runbook.

Details: [logging](logging.md), [monitoring](monitoring.md), [tracing](tracing.md); method — [`observability` skill](../../.agents/skills/observability/SKILL.md).

## Checks

- [ ] Logging, monitoring and tracing standards met.
- [ ] Observability gate evidence in the release record.
