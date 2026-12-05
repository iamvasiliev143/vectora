# Playbook: Disaster recovery

Recover a system from loss of its primary environment or data.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [emergency response workflow](../workflows/emergency-response.md).

## Trigger and detection

- Region loss, data corruption, ransomware, irreversible infrastructure loss.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Primary environment or data lost |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `cloud-engineer` — DR plan owner [A]
- `database-engineer` — restore and reconciliation [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Executive declares disaster and activates the DR plan.
2. [A] Confirm latest consistent restore point vs RPO.
3. [H] Freeze changes to the affected systems.

## Diagnosis

1. [A] Determine what is lost and since when.
2. [A] Check backup integrity (checksums, last restore test).

## Mitigation

1. [H] Restore to the recovery environment per runbooks.
2. [H] Redirect traffic after smoke tests.

## Recovery

1. [A] Reconcile data between restore point and loss.
2. [H] Plan return to primary.

## Verification

- Measured RTO and RPO recorded vs targets; core journeys pass smoke tests.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- DR drill improvements; backup gaps fixed.
- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Restore over the only remaining copy of evidence or data.
- Skip integrity checks to save time.
