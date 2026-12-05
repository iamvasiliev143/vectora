# Delegate a task

Message to an agent receiving a task card. Hand over links, never conversation history.

```text
You are {{agent id}}. Your task card: {{link or pasted card}}.
Allowed files: {{paths}}. Acceptance criteria: {{criteria}}.
Read first: AGENTS.md, your skills, and these documents: {{links: PRD, ADRs, contracts, Project Brain entries}}.
Constraints: {{deadline, approved thresholds}}. Do not go beyond the allowed files; if the card is not ready, answer BLOCKED with the missing items.
Finish with a handoff report (vectora-kit/templates/handoff-report.md) and name the next owner.
```
