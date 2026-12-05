---
name: backlog-management
description: Backlog — epics and user stories, story splitting (workflow steps, rules, data, interfaces), INVEST, acceptance criteria in Given/When/Then or "Done when", Definition of Ready, backlog refinement and hygiene. Use to write or refine epics and stories (backlog, epic, user story, story splitting, INVEST, refinement, Definition of Ready).
metadata:
  category: product
---

# Backlog management

## Purpose

Keep a backlog of small, valuable, verifiable items that agents can pick up without guesswork.

**Use when:** turning a PRD into stories or refining the backlog.

**Not for:** ordering by value (`prioritization`).

## Inputs

- PRD, epics, existing backlog.

## Outputs

- Epics and stories (`vectora-kit/templates/epic.md`, `vectora-kit/templates/user-story.md`) meeting Definition of Ready.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "backlog management"` for prior decisions, patterns and anti-patterns.
- [Epic template](../../../vectora-kit/templates/epic.md)
- [User story template](../../../vectora-kit/templates/user-story.md)

## Steps

1. **Epic.** Write the epic: outcome, scope, non-goals, success metric.
   Done when the epic states value and boundaries.
2. **Split.** Split by workflow step, business rule, data variation or interface until each story fits one PR-sized change.
   Done when every story is independently valuable and testable.
3. **Criteria.** Write observable acceptance criteria including negative and edge cases.
   Done when each criterion names an observable result and evidence.
4. **Ready.** Check Definition of Ready: owner, criteria, dependencies, design notes.
   Done when stories pass or are marked not ready with the gap.

## Best practices

- Vertical slices over layer-by-layer stories.
- Negative paths are first-class criteria.
- Delete stale backlog items rather than hoard them.

## Common mistakes

- Technical tasks dressed as stories.
- Criteria like "works well".
- Stories too big for one review.

## Example

Epic "team invitations" split into: send invite, accept invite, revoke invite, invitation audit — each with criteria such as "accepting an expired invite returns 410 and creates no membership".

## Reusable prompt

```text
Apply the Backlog management skill (.agents/skills/backlog-management/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Split the epic into INVEST stories with observable acceptance criteria and check each against Definition of Ready.
Return: Epics and stories (vectora-kit/templates/epic.md, vectora-kit/templates/user-story.md) meeting Definition of Ready..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
