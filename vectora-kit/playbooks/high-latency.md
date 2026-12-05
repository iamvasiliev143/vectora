# Playbook: High latency

Requests are slow; users wait or time out.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- Latency SLO burn, timeouts in clients, queue age growth.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `performance-engineer` — latency breakdown [A]
- `cloud-engineer` — network path [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Is it all endpoints or some? One region or all? One dependency?
2. [H] Roll back if correlated with a release.

## Diagnosis

1. [A] Trace breakdown; find waits: DB, locks, dependency, network, GC.
2. [A] Check timeouts and retries amplifying load.

## Mitigation

1. [H] Open circuit breakers to slow dependencies; serve degraded responses.
2. [H] Scale the bottleneck if saturated.

## Recovery

1. [A] Fix root cause; tune timeouts and retries per `resilience-patterns`.

## Verification

- p95/p99 within SLO; no timeout errors.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Increase timeouts across the board.
