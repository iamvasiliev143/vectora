# Playbook: Broken deployment

New instances fail to start, crash-loop or fail health checks.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [release workflow](../workflows/release.md).

## Trigger and detection

- CrashLoopBackOff, failing readiness, deployment stuck, pipeline health gate failure.

## Severity

| Severity | Condition |
| --- | --- |
| Sev2 | Rollout stuck, old version still serving |
| Sev1 | No healthy instances |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `devops-engineer` — deployment diagnosis; workload events [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Pause or abort the rollout; ensure old replicas keep serving.
2. [A] Read events and startup logs of failing instances.

## Diagnosis

1. [A] Typical causes: missing config or secret, migration not applied, image architecture mismatch, probe misconfiguration, resource limits.

## Mitigation

1. [H] Roll back to the previous artifact.
2. [H] Fix configuration through the pipeline, not by hand.

## Recovery

1. [A] Add a pre-deploy check that would have caught it.

## Verification

- All replicas healthy on the intended version.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Delete the deployment to "start fresh".
- Disable readiness probes to get pods running.
