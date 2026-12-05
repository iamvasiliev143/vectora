# Playbook: Scaling under load

Load exceeds capacity: saturation, queueing, timeouts.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- Saturation alerts (CPU, concurrency, pool, queue age), latency growth with traffic.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `performance-engineer` — bottleneck analysis [A]
- `devops-engineer` — scaling configuration [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Identify the saturated resource and the first bottleneck.
2. [H] Scale out stateless tiers; raise autoscaling limits within downstream capacity.
3. [H] Enable load shedding or rate limits for non-critical traffic.

## Diagnosis

1. [A] Check downstream limits: database connections, third-party quotas.
2. [A] Separate organic traffic from abuse or retry storms.

## Mitigation

1. [H] Add read replicas or caches if read-bound.
2. [H] Defer batch jobs.
3. [H] Block abusive traffic at the edge.

## Recovery

1. [A] Capacity plan for the new demand level (`capacity-planning`).

## Verification

- Latency and errors normal at current load; headroom restored.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Scale the application beyond database connection limits.
- Disable timeouts to "let requests finish".
