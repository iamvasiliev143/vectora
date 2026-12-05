# Workflow: Emergency response

## Purpose

Coordinate a crisis spanning several systems, regions or a security and availability event at once.

## Trigger

Region outage, multi-system failure, major security breach, or data loss risk.

Keywords: region down, disaster, multiple systems, data loss, crisis, emergency, ransomware.

## Actors

- `incident-commander` — overall command
- `sre` — reliability workstream lead
- `security-architect` — security workstream lead
- `cloud-engineer` — region and DR decisions input
- Human communications lead — external communications
- `context-engineer` — records
- Human owners — executive decisions, DR activation, disclosure

## Inputs

- Signals from several incidents; DR plans; business priorities.

## Sequence

```mermaid
flowchart LR
  S1["1. Declare emergency, workstreams"]
  subgraph P2[parallel]
    S2["2. Availability workstream"]
    S3["3. Security workstream"]
    S4["4. DR options"]
  end
  S5["5. Decide DR activation"]
  S6["6. Coordinated recovery and comms"]
  S7["7. Joint postmortem"]
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S2 --> S5
  S3 --> S5
  S4 --> S5
  S5 --> S6
  S6 --> S7
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `incident-commander` | Declare emergency, workstreams | command structure | Executive human informed |
| 2 (A) | `sre` | Availability workstream | mitigation plan | — |
| 3 (A) | `security-architect` | Security workstream | containment plan | — |
| 4 (A) | `cloud-engineer` | DR options | failover proposal | — |
| 5 | human executive | Decide DR activation | decision | Human decision |
| 6 | `incident-commander` | Coordinated recovery and comms | timeline, updates | — |
| 7 | `sre` | Joint postmortem | postmortem | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Workstreams run in parallel under one commander (group A), each with its own playbook.

## Checkpoints

- Single source of truth for status.
- DR activation is a recorded human decision.

## Quality gates

- Playbooks: `vectora-kit/playbooks/region-outage.md`, `vectora-kit/playbooks/disaster-recovery.md`, `vectora-kit/playbooks/security-breach.md`.

## Escalation

- Directly to executive human owners; agents prepare options only.

## Outputs and artifacts

- Emergency record, decisions log, postmortem, DR drill improvements.
