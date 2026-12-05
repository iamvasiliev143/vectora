---
name: decision-analysis
description: Structured comparison of alternatives — decision drivers, option shortlist including "keep current", standard matrix (advantages, disadvantages, risk, cost, complexity, migration difficulty), weighted scoring, recommendation with a calibrated confidence score and reversal conditions; decision record. Use whenever options must be compared (decision, trade-offs, comparison, options analysis, recommendation, confidence score).
metadata:
  category: governance
---

# Decision analysis

## Purpose

Compare alternatives fairly and transparently so the decision owner sees trade-offs, risks and how sure the recommendation really is.

**Use when:** choosing a technology, approach, vendor or design among two or more options.

**Not for:** implementing the chosen option or approving it — those belong to engineers and humans.

## Inputs

- Decision question and scope.
- Constraints and non-functional requirements from approved documents.
- Current state and existing ADRs.

## Outputs

- Decision record (`vectora-kit/templates/decision-record.md`).
- Scored matrix with weights.
- Recommendation, confidence score and reversal conditions.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "decision analysis"` for prior decisions, patterns and anti-patterns.
- [Decision record template](../../../vectora-kit/templates/decision-record.md)
- [ADR rules](../../../docs/adr/README.md)

## Steps

1. **Drivers.** List decision drivers (must-haves and weighted criteria) from requirements; get weights confirmed or mark them as assumptions.
   Done when every criterion has a weight and a source.
2. **Options.** Shortlist 3–5 realistic options including "keep current / do nothing". Drop options failing a must-have, with the reason.
   Done when the shortlist is justified.
3. **Matrix.** For every option: advantages, disadvantages, risk (likelihood × impact), cost (build + run, 3-year view), complexity, migration difficulty (low/medium/high with why). Facts cite sources; guesses are marked as assumptions.
   Done when no empty cell.
4. **Score.** Score 1–5 per criterion, multiply by weights, and run a sensitivity check: does the winner change if the top weight moves ±20%?
   Done when the winner's robustness is stated.
5. **Recommend.** Recommendation, confidence per the rubric, reversal conditions ("revisit if X"), and what evidence would raise confidence.
   Done when the record is complete and neutral.

## Best practices

- Confidence rubric: 0.9+ direct evidence in our context; 0.7–0.9 strong external evidence and a fitting precedent; 0.5–0.7 reasoned but untested; < 0.5 recommend a spike instead.
- Always include "keep current" — change must earn its cost.
- Separate facts from assumptions visually.
- Reversibility weighs heavily: a two-way door can be decided faster.

## Common mistakes

- Choosing first and back-filling the matrix.
- Ignoring run cost and migration cost.
- False precision — scores without stated reasoning.
- Confidence 0.95 on vendor marketing claims.

## Example

Question: cache for session data. Options: in-process, Redis, database table, keep current (no cache). Weighted on latency (0.3), consistency (0.25), ops cost (0.2), complexity (0.15), migration (0.1). Redis wins 4.1 vs DB table 3.6; sensitivity: DB table wins if ops cost weight ≥ 0.35; confidence 0.7; revisit if sessions exceed 1M concurrent.

## Reusable prompt

```text
Apply the Decision analysis skill (.agents/skills/decision-analysis/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Produce a decision record: drivers with weights, 3–5 options including "keep current", the full matrix, weighted scores with sensitivity, a recommendation with confidence and reversal conditions.
Return: Decision record (vectora-kit/templates/decision-record.md).; Scored matrix with weights.; Recommendation, confidence score and reversal conditions..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
