# Playbook: Region outage

A cloud region or availability zone is impaired.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [emergency response workflow](../workflows/emergency-response.md).

## Trigger and detection

- Provider status, multi-service failures in one region, zonal health checks failing.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Region down and no automatic failover |
| Sev2 | Zone impaired, capacity reduced |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `cloud-engineer` — failover options; DNS and traffic [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Confirm with provider status and our telemetry.
2. [A] Assess DR readiness: standby health, replication lag vs RPO.
3. [H] Freeze deployments.

## Diagnosis

1. [A] List affected services and dependencies.
2. [A] Estimate time to provider recovery vs RTO.

## Mitigation

1. [H] Executive decides failover per [disaster recovery](disaster-recovery.md).
2. [H] Shift traffic (DNS/global load balancer) to healthy region.
3. [H] Scale up standby capacity.

## Recovery

1. [H] Plan failback after the region is stable; rehearse it.
2. [A] Reconcile data across regions.

## Verification

- Traffic served from healthy region within SLO; replication direction correct.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Fail back immediately when the region recovers.
- Fail over without checking replication lag.
