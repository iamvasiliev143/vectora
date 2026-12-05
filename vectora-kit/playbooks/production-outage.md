# Playbook: Production outage

A service or core journey is down or erroring for users.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- SLO fast-burn alert, error-rate spike, synthetic check failure, user reports.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `observability-engineer` — telemetry queries [A]
- `release-manager` — recent release context [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Declare the incident and severity; open `vectora-kit/templates/incident-report.md`.
2. [A] Check what changed: last deploys, flag changes, config, infrastructure, dependencies.
3. [H] If a recent change correlates — roll back or turn the flag off (fastest safe action).
4. [A] Check dependency status pages and internal dependencies.

## Diagnosis

1. [A] Narrow by dimension: endpoint, region, tenant, version, dependency.
2. [A] Read traces of failing requests; find the first failing span.
3. [A] Compare with the last good period; form hypotheses with evidence.

## Mitigation

1. [H] Roll back ([rollback playbook](rollback.md)) or disable the feature flag.
2. [H] Shed load or scale out if saturation is the cause ([scaling](scaling.md)).
3. [H] Fail over a broken dependency to its fallback mode.

## Recovery

1. [H] Restore normal traffic gradually.
2. [A] Reconcile data written during the incident if writes failed partially.

## Verification

- SLIs back within SLO for a sustained period.
- No error backlog in queues; synthetic checks green.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Debug in production while users are down — mitigate first.
- Ship an untested fix as the first move when rollback is available.
