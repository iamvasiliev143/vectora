---
name: tutorial-writing
description: Tutorials and how-to guides (Diátaxis) — learning-oriented tutorials vs task-oriented how-tos, prerequisites, one path to a working result, verified steps from a clean state, troubleshooting, keeping commands in sync. Use for onboarding and how-to content (tutorial, how-to, getting started, onboarding).
metadata:
  category: documentation
---

# Tutorial writing

## Purpose

Get a newcomer to a working result quickly and reliably.

**Use when:** onboarding and task guides.

**Not for:** reference docs.

## Inputs

- Goal, audience, commands.

## Outputs

- Verified tutorial or how-to.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "tutorial writing"` for prior decisions, patterns and anti-patterns.
- [Documentation standard](../../../vectora-kit/standards/documentation.md)

## Steps

1. **Goal.** One outcome; prerequisites listed.
   Done when reader knows what they will get.
2. **Path.** Numbered steps with expected output.
   Done when no branching.
3. **Verify.** Run every step from a clean checkout.
   Done when all steps pass.
4. **Troubleshoot.** Common failures and fixes.
   Done when top errors covered.

## Best practices

- Show expected output after commands.
- Link to reference instead of explaining everything.

## Common mistakes

- Untested steps.
- Mixing tutorial and reference.

## Example

"Add a new agent" tutorial verified on a clean clone in 9 minutes.

## Reusable prompt

```text
Apply the Tutorial writing skill (.agents/skills/tutorial-writing/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Write the tutorial with prerequisites, verified steps, expected outputs and troubleshooting.
Return: Verified tutorial or how-to..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
