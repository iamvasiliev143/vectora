---
name: orchestration
description: Orchestrating work across the AI organization — routing a request to the right agent or workflow, decomposing into parallel and sequential steps, choosing the active profile or fallback agent, fresh-context reviews, delegation limits and handoffs. Use as the main session or a coordinator when a request spans several agents (orchestration, routing, delegate, multi-agent, workflow selection, fallback agent).
metadata:
  category: governance
---

# Orchestration

## Purpose

Route every request to the agent and workflow that own it, run independent work in parallel and keep accountability clear through handoffs.

**Use when:** a request is bigger than one agent's zone, or it is unclear which agent should act.

**Not for:** designing agents (`agent-engineering`) or running a council (`council-deliberation`).

## Inputs

- The request and its owner.
- Active profile and catalog (`vectora-kit/docs/catalog/agents.md`).
- Workflow definitions in `vectora-kit/workflows/`.

## Outputs

- Routing decision: workflow, agents, order, parallel groups.
- Task cards per step.
- Consolidated handoff to the human.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "orchestration routing"` for prior decisions, patterns and anti-patterns.
- [Organization structure and routing table](../../../vectora-kit/docs/organization/structure.md)
- [Workflows](../../../vectora-kit/workflows/README.md)
- [Autonomy levels](../../../policies/autonomy-levels.md)

## Runtime

The steps below are implemented by the [runtime](../../../vectora-kit/runtime/README.md): `npm run org -- start "<request>"` (classify, route, plan), `next` and `dispatch` (delegate with a context pack), `complete` and `approve` (handoffs and human gates), `review` (reviewers by changed files). Use them; confirm the plan with the human before dispatching.

## Runtime

The steps below are implemented by the [runtime](../../../vectora-kit/runtime/README.md): `npm run org -- start "<request>"` (classify, route, plan), `next` and `dispatch` (delegate with a context pack), `complete` and `approve` (handoffs and human gates), `review` (reviewers by changed files). Use them, and confirm the plan with the human before dispatching.

## Steps

1. **Classify.** Match the request to a workflow (feature, bug, incident, migration…) from `vectora-kit/workflows/README.md`; if none fits, use the closest and note the gap.
   Done when the request has a workflow and an accountable human.
2. **Route.** For each workflow step pick the owning agent from the catalog. If the agent is inactive in the profile, use its `fallback` or ask to activate it (`--profile`).
   Done when every step names an active agent.
3. **Decompose.** Split into task cards; run steps without dependencies in parallel with disjoint allowed files; sequence the rest. Major decisions go to a council.
   Done when the dependency graph has no cycles and parallel tasks share no files.
4. **Delegate.** Give each agent a task card and links, not conversation history. Reviews get a fresh session with task, criteria and diff only.
   Done when each delegation is self-contained.
5. **Integrate.** Collect handoff reports, check gates at each checkpoint, escalate blockers, and present a consolidated result for human decisions.
   Done when the human sees results, evidence, open decisions and next owners.

## Best practices

- Prefer the narrowest agent that owns the zone; generalists are fallbacks.
- Parallelize after contracts are agreed, never before.
- Keep delegation depth ≤ 2 and retries ≤ 3; beyond that, escalate.
- Record routing gaps so `agent-engineer` can fix the organization.

## Common mistakes

- Passing the author's conversation to the reviewer — kills independence.
- Two agents editing the same files in parallel.
- Letting one agent make a major architecture decision instead of convening a council.
- Silently using an inactive agent's zone without the fallback's skills.

## Example

Request: "add SSO for enterprise customers". Workflow `new-feature`: `product-manager` (PRD) → `decision-analyst` + `security-architect` in parallel → Architecture Council (major decision) → `delivery-manager` (cards) → `backend-engineer`, `frontend-engineer`, `qa-engineer` in parallel → `code-reviewer`, `security-reviewer` in fresh sessions → `release-manager`. In the `core` profile, `decision-analyst` falls back to `software-architect`.

## Reusable prompt

```text
Apply the Orchestration skill (.agents/skills/orchestration/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Classify the request, choose the workflow, route each step to an active agent (or fallback), mark parallel groups and checkpoints, and draft the first task cards.
Return: Routing decision: workflow, agents, order, parallel groups.; Task cards per step.; Consolidated handoff to the human..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
