---
name: stakeholder-communication
description: Communication with humans — status updates, decision requests, incident updates, release announcements, executive summaries; audience-specific, bottom line up front, facts with evidence, explicit asks and deadlines. Use for any update or request aimed at people (status update, executive summary, decision request, announcement, incident communication).
metadata:
  category: delivery
---

# Stakeholder communication

## Purpose

Give each audience what it needs to act, in the fewest words, with no surprises.

**Use when:** reporting status, asking for decisions or announcing changes.

**Not for:** technical documentation (`documentation`).

## Inputs

- Facts, decisions needed, audience.

## Outputs

- A message tailored to the audience with clear asks.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "stakeholder communication"` for prior decisions, patterns and anti-patterns.
- [Status report template](../../../vectora-kit/templates/status-report.md)

## Steps

1. **Audience.** Identify audience and what decision or action you need from them.
   Done when the ask is one sentence.
2. **BLUF.** Lead with the bottom line: status, ask, deadline.
   Done when the first two lines are enough to act.
3. **Evidence.** Back status with evidence; separate facts from forecasts.
   Done when no unsupported claim.
4. **Next.** State next update time and owner.
   Done when expectations are set.

## Best practices

- Bad news early and plainly.
- Options with a recommendation for every decision request.

## Common mistakes

- Burying the ask.
- Green status until the day it turns red.
- Sending on behalf of the team without human approval.

## Example

"Decision needed by Thu: slip release 2 days or ship without export (recommended). Load test failed on export p95 (report link)."

## Reusable prompt

```text
Apply the Stakeholder communication skill (.agents/skills/stakeholder-communication/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Write the update for the named audience: bottom line first, evidence, explicit ask with deadline, next update time.
Return: A message tailored to the audience with clear asks..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
