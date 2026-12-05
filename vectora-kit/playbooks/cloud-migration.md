# Playbook: Cloud migration

Move workloads between providers, regions or from on-premises to cloud.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [migration workflow](../workflows/migration.md).

## Trigger and detection

- Accepted ADR for a cloud migration; migration wave start.

## Severity

| Severity | Condition |
| --- | --- |
| Planned | Normal wave |
| Sev2 | Wave causing user impact |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `cloud-engineer` — plan owner [A]
- `software-engineer` — wave execution [A]
- `finops-engineer` — cost tracking [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Confirm wave readiness: dependencies mapped, rollback ready, DNS TTLs lowered.
2. [H] Freeze unrelated changes for the wave.

## Diagnosis

1. [A] Compare latency, errors and cost between old and new environments.

## Mitigation

1. [H] Route back to the old environment on breach.

## Recovery

1. [A] Reconcile data; decommission only after the agreed soak.

## Verification

- Parity on SLIs; data reconciled; cost within model.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Decommission the source before soak completes.
- Migrate data and compute in one irreversible step.
