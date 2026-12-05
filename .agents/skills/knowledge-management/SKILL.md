---
name: knowledge-management
description: Curating organizational knowledge — taxonomy and entry types, capture from handoffs and postmortems, deduplication and supersession, freshness reviews, ownership, linking knowledge to canonical documents, measuring reuse. Use when maintaining Project Brain or documentation as a whole (knowledge management, curation, deduplication, freshness, taxonomy, lessons learned).
metadata:
  category: governance
---

# Knowledge management

## Purpose

Keep organizational knowledge accurate, deduplicated, current and easy to find.

**Use when:** periodic curation, after incidents and releases, or when knowledge conflicts or rots.

**Not for:** writing individual product documents (`documentation`).

## Inputs

- Brain entries and docs.
- Recent handoff reports, postmortems, reviews.
- `npm run brain -- check` output.

## Outputs

- New, merged and superseded entries.
- Freshness report with owners.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "knowledge curation"` for prior decisions, patterns and anti-patterns.
- [Project Brain](../../../project-brain/README.md)
- [Documentation standard](../../../vectora-kit/standards/documentation.md)

## Steps

1. **Harvest.** Scan recent handoffs, postmortems and reviews for reusable lessons, patterns and anti-patterns.
   Done when candidates are listed with sources.
2. **Deduplicate.** Search for existing entries on each candidate; merge or supersede instead of adding near-duplicates.
   Done when no two active entries say the same thing.
3. **Freshen.** Review entries past `review_by`: confirm, update or supersede; assign an owner.
   Done when no active entry is past review date without an owner action.
4. **Report.** Summarize changes and reuse (entries cited in recent work).
   Done when the report is attached to the curation task.

## Best practices

- Prefer fewer, better entries.
- Every entry answers: when does this apply, what to do, why, source.
- Measure reuse; prune what nobody reads.

## Common mistakes

- Copying ADR text into the brain.
- Leaving superseded entries "active".
- Entries without dates or owners.

## Example

Monthly curation: 9 candidates from 4 postmortems; 3 merged into an existing anti-pattern, 4 new lessons, 2 superseded patterns; 6 stale entries refreshed.

## Reusable prompt

```text
Apply the Knowledge management skill (.agents/skills/knowledge-management/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Harvest lessons from the listed sources, deduplicate against Project Brain, refresh stale entries and report what changed.
Return: New, merged and superseded entries.; Freshness report with owners..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
