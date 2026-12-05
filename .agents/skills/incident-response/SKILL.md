---
name: incident-response
description: Incident response — detection and declaration, severity levels, roles (commander, operations, communications, scribe), playbook selection, timeline keeping, mitigation before root cause, stakeholder updates, handover to postmortem; agents assist, humans act in production. Use when an incident starts or is ongoing (incident, outage, sev1, war room, incident commander).
metadata:
  category: reliability
---

# Incident response

## Purpose

Restore service fast with clear roles and calm, factual communication.

**Use when:** any production incident or security event.

**Not for:** post-incident analysis (`root-cause-analysis`).

## Inputs

- Alerts, user reports, dashboards.

## Outputs

- Incident record, timeline, status updates, postmortem handover.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "incident response"` for prior decisions, patterns and anti-patterns.
- [Playbooks](../../../vectora-kit/playbooks/README.md)
- [Incident report template](../../../vectora-kit/templates/incident-report.md)
- [Production incident workflow](../../../vectora-kit/workflows/production-incident.md)

## Steps

1. **Declare.** Assess severity, open the record, assign roles.
   Done when roles and severity recorded.
2. **Stabilize.** Pick the playbook; mitigate first (rollback, flag off, scale) — humans execute.
   Done when impact stops growing.
3. **Communicate.** Updates on a fixed cadence with facts and next update time.
   Done when no gap beyond cadence.
4. **Close.** Confirm recovery with SLIs; schedule postmortem.
   Done when postmortem owner and date set.

## Best practices

- Mitigate before diagnosing.
- One commander; others act.

## Common mistakes

- Debugging in production while users suffer.
- Speculation in updates.

## Example

Sev1 checkout errors after deploy: rollback proposed at minute 6, executed by on-call at 9, recovered at 12; updates every 15 minutes.

## Reusable prompt

```text
Apply the Incident response skill (.agents/skills/incident-response/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Classify severity, assign roles, select the playbook, maintain the timeline and draft status updates.
Return: Incident record, timeline, status updates, postmortem handover..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
