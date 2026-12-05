# Playbook: Framework migration

Move code to a new framework or major version incrementally.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [migration workflow](../workflows/migration.md).

## Trigger and detection

- End of support, accepted ADR, blocking defects in the old framework.

## Severity

| Severity | Condition |
| --- | --- |
| Planned | Normal increment |
| Sev3 | Increment regresses behaviour |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `software-engineer` — incremental plan [A]
- `qa-engineer` — regression scope [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [A] Inventory usages and incompatibilities; codemods available.
2. [A] Characterization tests for areas to migrate.

## Diagnosis

1. [A] Track regressions per increment; bisect quickly.

## Mitigation

1. [H] Revert the increment; keep both frameworks running side by side behind routing or adapters.

## Recovery

1. [A] Continue with smaller increments.

## Verification

- Regression pack green; performance budgets held.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Big-bang rewrite.
- Migrate without characterization tests.
