# Workflow: Production incident

## Purpose

Restore service quickly, communicate clearly and learn without blame.

## Trigger

An SLO burn alert, a monitoring signal or user reports of degraded service.

Keywords: outage, down, incident, sev1, errors in production, unavailable, degraded, alert firing.

## Actors

- `incident-commander` — coordination, timeline, updates
- `sre` — diagnosis and mitigation proposals; RCA after recovery
- `observability-engineer` — telemetry queries
- `context-engineer` — records the incident
- Human owners — on-call executes production actions

## Inputs

- Alerts, dashboards, recent deploys and changes.

## Sequence

```mermaid
flowchart LR
  S1["1. Declare severity, roles"]
  subgraph P2[parallel]
    S2["2. Select playbook, propose mitigation"]
    S3["3. Narrow down with telemetry"]
    S4["4. Status updates on cadence"]
  end
  S5["5. Execute mitigation"]
  S6["6. Confirm recovery, close"]
  S7["7. RCA and postmortem"]
  S8["8. Brain entry, anti-patterns"]
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S2 --> S5
  S3 --> S5
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `incident-commander` | Declare severity, roles | `vectora-kit/templates/incident-report.md` | — |
| 2 (A) | `sre` | Select playbook, propose mitigation | mitigation proposal | — |
| 3 (A) | `observability-engineer` | Narrow down with telemetry | hypotheses with evidence | — |
| 4 (A) | `incident-commander` | Status updates on cadence | updates | — |
| 5 | human on call | Execute mitigation | action log | SLIs recovering |
| 6 | `incident-commander` | Confirm recovery, close | incident record | — |
| 7 | `sre` | RCA and postmortem | `vectora-kit/templates/postmortem.md` | — |
| 8 | `context-engineer` | Brain entry, anti-patterns | incident entry | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Diagnosis, telemetry analysis and communication run in parallel (group A). Agents never execute production changes.

## Checkpoints

- Mitigation before root cause.
- Recovery confirmed by SLIs, not by feeling.
- Postmortem scheduled with an owner.

## Quality gates

- `vectora-kit/checklists/incident-review.md` for the postmortem.

## Escalation

- Sev1 or customer data affected → human incident owner immediately; security suspicion → [security incident](security-incident.md).
- Multi-system crisis → [emergency response](emergency-response.md).

## Outputs and artifacts

- Incident record, timeline, status updates, postmortem, actions with owners, Project Brain entry.
