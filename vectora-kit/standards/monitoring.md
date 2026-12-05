# Standard: Monitoring

## Scope

Metrics, dashboards and alerting.

## Rules

1. Each service exposes RED metrics (rate, errors, duration) per operation; resources expose USE (utilization, saturation, errors).
2. Metric names follow OpenTelemetry semantic conventions; labels have bounded cardinality (no user ids, emails, raw URLs).
3. SLOs are defined per user journey and approved by the owner; alerts are SLO burn-rate based (fast and slow windows).
4. Every alert has an owner, a runbook and an expected action; alerts without action are removed.
5. Dashboards: one per service with SLO status, RED, saturation and dependencies.

## Checks

- [ ] Alerts link runbooks.
- [ ] Cardinality budget respected.
