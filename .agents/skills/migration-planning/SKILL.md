---
name: migration-planning
description: Planning migrations — strangler fig, parallel run, dual write with reconciliation, expand/contract, feature-flag cutovers, rollback at every step, data validation, cutover rehearsal, success criteria. Use to plan cloud, framework, data or system migrations (migration plan, strangler fig, cutover, parallel run, rollback plan).
metadata:
  category: architecture
---

# Migration planning

## Purpose

Move from old to new in reversible steps with verification at each one.

**Use when:** any migration of systems, frameworks, data or infrastructure.

**Not for:** executing steps (`software-engineer` agent).

## Inputs

- Current and target state, constraints, downtime tolerance.

## Outputs

- Migration plan (`vectora-kit/templates/migration-plan.md`).

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "migration planning"` for prior decisions, patterns and anti-patterns.
- [Migration plan template](../../../vectora-kit/templates/migration-plan.md)
- [Migration review checklist](../../../vectora-kit/checklists/migration-review.md)

## Steps

1. **Slice.** Break into independently shippable steps.
   Done when each step has value or de-risks.
2. **Reversibility.** Define rollback and point of no return per step.
   Done when every step has a rollback.
3. **Verification.** Define reconciliation and success criteria per step.
   Done when criteria are measurable.
4. **Rehearse.** Plan rehearsals of cutover and rollback with timings.
   Done when rehearsals are scheduled.

## Best practices

- Strangle by route or capability.
- Run old and new in parallel and compare.

## Common mistakes

- Big-bang cutovers.
- No reconciliation.

## Example

Mongo → Postgres: dual write, backfill, parallel read comparison, flag cutover, rollback by flag, contract after 2 weeks.

## Reusable prompt

```text
Apply the Migration planning skill (.agents/skills/migration-planning/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Write a migration plan with steps, rollback per step, reconciliation, success criteria and rehearsals.
Return: Migration plan (vectora-kit/templates/migration-plan.md)..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
