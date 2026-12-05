# Playbook: Release failure

A deployment fails mid-way or verification fails after deploy.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [release workflow](../workflows/release.md).

## Trigger and detection

- Pipeline failure during deploy, canary analysis failure, failed smoke tests.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `release-manager` — release state [A]
- `devops-engineer` — pipeline diagnosis [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Determine state: which components and migrations are applied.
2. [H] Halt the rollout; keep the canary at minimum or abort.

## Diagnosis

1. [A] Read pipeline logs and canary analysis; compare to the release record.

## Mitigation

1. [H] Abort and roll back to the previous artifact.
2. [H] If migration applied, follow the release record rollback order.

## Recovery

1. [A] Fix forward with a new release candidate; rerun gates.

## Verification

- All components on one consistent version; SLIs normal.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Patch production by hand to "finish" the release.
