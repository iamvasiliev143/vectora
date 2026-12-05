# Checklist: Production readiness

Owner: `release-validator` · Used in: pre-release gate for new services and major features

## When to use

Before a new service or a major feature first serves production traffic; again after major architectural changes. Not needed for routine releases of an already-ready service (use the release review).

## Checklist

### Ownership

- [ ] A named human owner and on-call rotation exist.
- [ ] Escalation path documented; agent zones listed in code ownership.

### Observability

- [ ] SLIs and SLOs defined and approved.
- [ ] Every alert has an owner, a runbook and an action; burn-rate alerts for SLOs.
- [ ] Logs, metrics and traces per standards; trace context propagates through queues.
- [ ] Dashboards answer the runbook questions.

### Resilience

- [ ] Timeouts, retries with jitter, circuit breakers on every dependency.
- [ ] Load test at expected peak plus approved headroom; first bottleneck known.
- [ ] Failure modes reviewed (FMEA or chaos experiment).
- [ ] Graceful shutdown and health probes correct.

### Data

- [ ] Backups automated; restore tested with a recorded date.
- [ ] Migrations backward compatible; rollback order documented.
- [ ] Personal data mapped; retention and deletion implemented.

### Security

- [ ] Threat model current; security review PASS.
- [ ] Secrets in the secret store; least-privilege identities.
- [ ] Dependencies scanned; SBOM produced.

### Delivery

- [ ] Deployment strategy and rollback tested.
- [ ] Feature flags with owners and kill switches for risky paths.
- [ ] Capacity and cost estimated and approved.

### Documentation

- [ ] Runbooks, architecture overview and API docs current.
- [ ] Project Brain context updated (dependencies, ownership).

## Evidence

Readiness report attached to the release record with links per item; verdict: ready / ready with conditions (owner, date) / not ready.
