# Playbook: High CPU

CPU saturation causes latency or throttling.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- CPU saturation or throttling alerts, event loop delay growth.

## Severity

| Severity | Condition |
| --- | --- |
| Sev2 | Latency SLO burning |
| Sev3 | High CPU without user impact |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `performance-engineer` — CPU profiling [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Scale out if horizontally scalable.
2. [A] Check for traffic spikes, retry storms, runaway jobs.

## Diagnosis

1. [A] CPU profile / flame graph from a reproduction.
2. [A] Look for regex backtracking, serialization of large payloads, hot loops.

## Mitigation

1. [H] Throttle or stop runaway jobs; rate-limit abusive clients; roll back.

## Recovery

1. [A] Optimize hot path with before/after measurement.

## Verification

- CPU and latency normal under the same traffic.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Raise CPU limits without understanding the cause.
