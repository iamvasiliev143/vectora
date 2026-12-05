---
name: delivery-planning
description: Planning and executing work — vertical breakdown, the task card with an owner, allowed files, input and criteria (Definition of Ready), dependency graph and critical path, task states, status report, release coordination, escalating blockers. Use it when an accepted specification or ADR needs to become tasks for agents and humans and be taken to release (task decomposition, planning, dependencies, status report, release coordination, escalation).
metadata:
  category: delivery
---

# Planning and executing work

## Purpose

This skill turns an accepted specification or ADR into a graph of tasks that agents and humans can pick up without clarification, and drives them to release. It does not change requirements or architecture: a discrepancy goes back to the specification owner or the architect. A production release is approved by a human.

## Inputs

- Accepted specification or ADR.
- Active profile and agent catalog.
- Capacity and deadlines.

## Outputs

- Task cards, dependency graph with critical path, status reports.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "planning dependencies"` for prior decisions, patterns and lessons.
- [Agents and workflow](../../../vectora-kit/docs/agents.md): [agents table](../../../vectora-kit/docs/catalog/agents.md), [agent task](../../../vectora-kit/docs/agents.md#agent-task), [task states](../../../vectora-kit/docs/agents.md#task-states), [rules and authority](../../../vectora-kit/docs/agents.md#rules-and-authority).
- [AGENTS.md](../../../AGENTS.md) — [invariants](../../../AGENTS.md#invariants) and working rules.
- [engineering standards](../../../vectora-kit/standards/README.md) — rules for code, documentation and [agents and workflow](../../../vectora-kit/docs/agents.md).
- Implementation plan, acceptance matrix and release procedure, if the project has them (for example `docs/implementation-plan.md`, `docs/acceptance-matrix.md`).
- Templates for the card, graph, status report and release — [../../../vectora-kit/templates/task-card.md](../../../vectora-kit/templates/task-card.md).

## Steps

1. **Input.** Take an accepted specification, ADR or defect. If there is no input or it contradicts the documents, the task stays in analysis and the owner gets a question.
   Done when the work has a link to an accepted input and its owner.
2. **Vertical breakdown.** Cut the work into tasks with a verifiable result from the interface to the test: "sign-up by email with confirmation", not "users table". The first task is an end-to-end thin thread; the others build on it.
   **Rule:** one task — one owner agent from the [agents table](../../../vectora-kit/docs/catalog/agents.md) and one file zone. A task that needs two agents is split.
   Done when every task can be handed off and verified separately.
3. **Task card (Definition of Ready).** Owner, allowed files, input (specification, ADR, contract version), "Done when" criteria, required checks and independent reviewers. Changes affecting [invariants](../../../AGENTS.md#invariants), authorization, secrets, personal data and external integrations always get an independent reviewer (`code-reviewer`, `security-reviewer`, for personal data — `privacy-specialist`).
   Done when the card is filled in per the template and the task moves to ready.
   **Rule:** cards, the graph and status reports do not duplicate documents. Tasks can be tracked in GitHub Issues/Projects or in Notion — the project records the choice and location; a card links to documents instead of copying them.
4. **Dependency graph.** Blocking and unblocked tasks, including external ones: access, an agreement, a customer decision. An external dependency has an addressee and a deadline, not just a "waiting" mark.
   **Rule:** two tasks do not change the same files at the same time; the contract between parts of the system is agreed before parallel work.
   Done when the graph has no cycles, the critical path is named and external dependencies are marked.
5. **Execution.** Track the [task states](../../../vectora-kit/docs/agents.md#task-states). Blocking — with a reason and an addressee; a change request returns the task to the assignee; completion — only with evidence of checks.
   Done when every task in progress has a state, an owner and the date of the last change.
6. **Status report.** Done with evidence, in progress, blockers with addressees, release risks, decisions needed from humans.
   Done when every field of the status report template is filled in and every blocker has an addressee.
7. **Escalation.** A blocker goes to the owner of the decision: product — `product-manager`, architecture — `software-architect`, anything unresolved — a human. The time after which a blocker is escalated is set by the project; if it is not set — a question for the owner.
   Done when the escalation contains facts, options and the decision needed.
8. **Release.** Release contents, backward compatibility of migrations and configuration, rollback order, closed acceptance criteria, independent reports. Preparation and rollout — the `release-delivery` skill. Agents do not deliver to production without human approval.
   Done when the release checklist is filled in and the human approval is recorded.

## Best practices

- Contracts first, then parallel tasks with disjoint allowed files.
- One owner per card.
- Escalate with options, not just problems.

## Common mistakes

- Cards without verifiable criteria.
- Parallel tasks editing the same files.
- Status "green" without evidence.

## Example

ADR for audit logging → 6 cards; contract card blocks the rest; storage, UI and tests in parallel; critical path contract → write path → read API.

## Reusable prompt

```text
Apply the delivery-planning skill (.agents/skills/delivery-planning/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Break the accepted document into task cards with owners, allowed files and criteria, build the dependency graph and mark the critical path.
Cite evidence for every claim; list open questions separately.
```

## Checks

- [ ] Every task has one owner, allowed files, an input and criteria.
- [ ] Changes to invariants, access, secrets and personal data have independent reviewers.
- [ ] The graph has no cycles; the critical path and external dependencies have addressees.
- [ ] Completion is confirmed by check commands (`npm run check`, `npm run check:docs` when documentation changed) and their outcome.
- [ ] Cards and reports link to documents instead of copying them.
- [ ] Release: contents, rollback order, compatibility, human approval.

## Out of scope

- The content of requirements — `product-requirements`; architecture — `architecture-decisions`.
- Implementing a task — `task-execution`; rollout and rollback — `release-delivery`.
- Operations after release — `operations`.
