# Kick-off

For the main session acting as orchestrator ([`orchestration` skill](../../../.agents/skills/orchestration/SKILL.md)).

```text
Request: {{request}}
Requested by: {{human role}}

1. Classify the request against vectora-kit/workflows/README.md and name the workflow.
2. Run: npm run brain -- query "{{topic}}" and list binding ADRs, patterns, anti-patterns and lessons.
3. For each workflow step, name the owning agent from vectora-kit/docs/catalog/agents.md; if inactive in the current profile, name its fallback or propose activating it.
4. Mark parallel groups, checkpoints that need a human, and decisions that need a council (policies/approval-matrix.md).
5. Draft the first task cards (vectora-kit/templates/task-card.md) — owner, allowed files, input, Done when.
Return the plan and the decisions you need from the human before starting. Do not start work that needs approval.
```
