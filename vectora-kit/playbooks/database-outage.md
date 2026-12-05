# Playbook: Database outage

The primary database is unavailable, read-only, or saturated.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- Connection errors, replication alarms, storage full, lock pile-ups, failover events.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `database-engineer` — database diagnosis [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Confirm scope: primary, replicas, pooler, network.
2. [A] Check storage, connections, long transactions and locks (exported metrics).
3. [H] Stop non-critical writers: batch jobs, backfills, migrations.

## Diagnosis

1. [A] Identify blocking queries or lock chains from exported views.
2. [A] Check recent migrations and deploys.
3. [A] Check failover state and replication lag.

## Mitigation

1. [H] Terminate the blocking session(s) agreed in the incident channel.
2. [H] Fail over to a healthy replica per the runbook.
3. [H] Free storage (expand volume) rather than deleting data.
4. [H] Put the app in degraded/read-only mode via flag.

## Recovery

1. [H] Re-enable writers gradually; resume backfills last.
2. [A] Reconcile writes during failover; check for lost transactions vs RPO.

## Verification

- Error rate and latency normal; replication healthy; storage headroom restored.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Capacity and alert review (storage, connections) by `sre`.
- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Run `VACUUM FULL` or heavy DDL during the incident.
- Restore from backup before confirming the data loss scope.
