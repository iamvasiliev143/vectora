# Playbook: Rollback

Return to the last good release.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [rollback workflow](../workflows/rollback.md).

## Trigger and detection

- Failed post-deploy verification, SLO breach after release, incident correlated with release.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Core user journey unavailable or data at risk for many users |
| Sev2 | Significant degradation or a subset of users affected |
| Sev3 | Minor degradation with a workaround |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `release-manager` — last good version [A]
- `database-engineer` — schema compatibility [A]
- `devops-engineer` — rollback mechanics [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Identify last good version and artifact digest from the release record.
2. [A] Check schema compatibility and what rollback does not undo.
3. [H] Decide rollback vs flag-off vs forward fix.

## Diagnosis

1. [A] Confirm the release correlates with the symptoms (time, version, endpoints).

## Mitigation

1. [H] Execute rollback through the pipeline (not by hand).
2. [H] Disable new feature flags first if they isolate the problem.

## Recovery

1. [A] Plan fix-forward with a failing test.
2. [A] Update release record.

## Verification

- SLIs recovered; version reported by services matches the last good version.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Roll back across an incompatible migration.
- Rebuild "the old version" instead of redeploying the recorded artifact.
