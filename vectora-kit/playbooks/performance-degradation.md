# Playbook: Performance degradation

Latency or throughput degrades without a full outage.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [performance optimization workflow](../workflows/performance-optimization.md).

## Trigger and detection

- Latency SLO slow-burn alert, p95/p99 growth, user complaints.

## Severity

| Severity | Condition |
| --- | --- |
| Sev2 | SLO burning |
| Sev3 | Degradation within SLO |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `performance-engineer` — profiling and measurements [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Correlate with deploys, traffic, data growth, dependencies.
2. [H] Roll back if a release correlates.

## Diagnosis

1. [A] Break down latency by span; find the slowest component.
2. [A] Check query plans, cache hit ratio, GC and saturation.

## Mitigation

1. [H] Apply quick mitigations: cache warm-up, scale, disable expensive feature via flag.

## Recovery

1. [A] Fix via [performance optimization workflow](../workflows/performance-optimization.md) with before/after measurement.

## Verification

- p95/p99 back within budget on the same profile.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Claim recovery from averages.
