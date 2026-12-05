# Playbook: Memory leak

Process memory grows until OOM kills or GC thrashing.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [production incident workflow](../workflows/production-incident.md).

## Trigger and detection

- Memory growth alerts, OOMKilled events, rising GC pauses.

## Severity

| Severity | Condition |
| --- | --- |
| Sev2 | Restarts affecting users |
| Sev3 | Growth without user impact yet |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `performance-engineer` — heap analysis [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Keep the service available: rolling restarts on a schedule as a stopgap.
2. [A] Correlate growth start with releases and traffic.

## Diagnosis

1. [A] Heap snapshots from a staging reproduction (or a human-captured production snapshot without personal data).
2. [A] Diff snapshots; follow retainers ([memory-profiling](../../.agents/skills/memory-profiling/SKILL.md)).

## Mitigation

1. [H] Roll back the release that introduced the leak.
2. [H] Lower traffic to affected instances.

## Recovery

1. [A] Fix and verify flat memory over a soak test.

## Verification

- Memory flat over a soak period at production-like load.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Just raise memory limits.
- Take heap dumps with personal data into agent context.
