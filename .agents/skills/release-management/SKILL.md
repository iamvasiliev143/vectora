---
name: release-management
description: Release management — release calendar and scope, release candidate assembly, go/no-go package for the Release Council, release record and notes, communication, post-release verification, release history. Use to plan, validate or record a release (release management, go/no-go, release candidate, release notes, release history).
metadata:
  category: delivery
---

# Release management

## Purpose

Ship releases predictably with verified readiness and recorded history.

**Use when:** every release.

**Not for:** build and deploy mechanics (`release-delivery`).

## Inputs

- Merged changes, gate results, incidents, error budget.

## Outputs

- Release record, release notes, go/no-go package.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "release management"` for prior decisions, patterns and anti-patterns.
- [Release record template](../../../vectora-kit/templates/release-record.md)
- [Release notes template](../../../vectora-kit/templates/release-notes.md)
- [Release review checklist](../../../vectora-kit/checklists/release-review.md)
- [Release workflow](../../../vectora-kit/workflows/release.md)

## Steps

1. **Scope.** Assemble included changes, migrations, flags, breaking changes; set the version per SemVer.
   Done when scope and version are recorded.
2. **Readiness.** Run `npm run gates -- --stage pre-release`; collect evidence; check error budget.
   Done when every gate has a result.
3. **Go/no-go.** Prepare the package for the Release Council: evidence, risks, rollback.
   Done when the council can decide from the package.
4. **Record.** After release: verification results, notes published (by a human, or by an agent on the release owner's explicit instruction — `policies/autonomy-levels.md`), record in `project-brain/releases/`.
   Done when history is complete.

## Best practices

- Small, frequent releases reduce risk.
- Rollback plan is part of readiness, not an afterthought.

## Common mistakes

- Releasing with a failing required gate.
- Notes written from memory instead of merged changes.

## Example

v3.0.0: breaking API change → major version; go/no-go package shows all gates green except load test; council decides go with flag-off export.

## Reusable prompt

```text
Apply the Release management skill (.agents/skills/release-management/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Assemble the release candidate: scope, version, gate evidence, risks, rollback, and a go/no-go package for the Release Council.
Return: Release record, release notes, go/no-go package..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
