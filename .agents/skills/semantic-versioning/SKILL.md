---
name: semantic-versioning
description: Semantic versioning and automated releases — SemVer rules (major/minor/patch, pre-releases), Conventional Commits to version bumps, changelog generation, release tagging, API and package versioning, deprecation notes. Use to version packages, APIs or apps and automate release notes (SemVer, semantic release, changelog, conventional commits, version bump).
metadata:
  category: delivery
---

# Semantic versioning and releases

## Purpose

Communicate compatibility through version numbers and generate release notes from history.

**Use when:** every release of a package, API or app.

**Not for:** deployment strategy.

## Inputs

- Merged commits, public API changes.

## Outputs

- Version number, changelog, tag.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "semantic versioning and releases"` for prior decisions, patterns and anti-patterns.
- [Versioning standard](../../../vectora-kit/standards/versioning.md)
- [Semantic release standard](../../../vectora-kit/standards/semantic-release.md)
- [Commit standard](../../../vectora-kit/standards/commits.md)

## Steps

1. **Classify.** Classify changes from commits and API diffs.
   Done when every change has a bump type.
2. **Bump.** Breaking → major; feature → minor; fix → patch.
   Done when version follows SemVer.
3. **Changelog.** Generate grouped notes; edit for clarity.
   Done when notes mention migrations and breaking changes.
4. **Tag.** Tag the exact commit of the artifact.
   Done when tag matches artifact digest.

## Best practices

- `feat!:` or `BREAKING CHANGE:` footer for breaking changes.
- 0.x means unstable — say so.

## Common mistakes

- Breaking changes in minors.
- Hand-written changelogs drifting from history.

## Example

Commits with one `feat!:` → 2.4.1 → 3.0.0 with a migration note.

## Reusable prompt

```text
Apply the Semantic versioning and releases skill (.agents/skills/semantic-versioning/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Classify the changes, compute the version, and produce the changelog and tag plan.
Return: Version number, changelog, tag..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
