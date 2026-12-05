---
name: disaster-recovery
description: Disaster recovery — RPO/RTO from approved documents, backup strategy and restore testing, DR patterns (backup/restore, pilot light, warm standby, active-active), region failover and failback, dependency mapping, DR drills. Use to design or test recovery from major failures (disaster recovery, DR, RPO, RTO, backup, restore, failover).
metadata:
  category: reliability
---

# Disaster recovery

## Purpose

Recover from major failures within agreed RPO and RTO, proven by drills.

**Use when:** designing resilience for critical systems or running drills.

**Not for:** routine incidents.

## Inputs

- Approved RPO/RTO, architecture, dependencies.

## Outputs

- DR plan, runbooks, drill report.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "disaster recovery"` for prior decisions, patterns and anti-patterns.
- [Disaster recovery playbook](../../../vectora-kit/playbooks/disaster-recovery.md)

## Steps

1. **Targets.** Take RPO/RTO from approved documents per system.
   Done when targets sourced.
2. **Pattern.** Choose pattern meeting targets at acceptable cost.
   Done when cost vs target shown.
3. **Backups.** Automated, encrypted, immutable copies; restore tested.
   Done when last restore test date recorded.
4. **Drill.** Run failover and failback drills; measure actual RPO/RTO.
   Done when drill report with timings.

## Best practices

- A backup not restored is not a backup.
- Include dependencies and DNS in the plan.

## Common mistakes

- Same-account backups only.
- Never practising failback.

## Example

Warm standby drill: RTO 38 min (target 60), RPO 3 min (target 5); DNS TTL issue found and fixed.

## Reusable prompt

```text
Apply the Disaster recovery skill (.agents/skills/disaster-recovery/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Design the DR approach against approved RPO/RTO, define backups and restore tests, and plan a drill.
Return: DR plan, runbooks, drill report..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
