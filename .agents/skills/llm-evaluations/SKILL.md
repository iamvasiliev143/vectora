---
name: llm-evaluations
description: Evaluating AI features and models — eval datasets from real cases, rubrics, code-based and model-graded scoring, pairwise comparison, faithfulness and safety evals, statistical significance, regression gates in CI, online metrics, cost and latency tracking. Use before shipping or changing any AI feature, prompt or model (evals, LLM evaluation, rubric, LLM-as-judge, regression).
metadata:
  category: ai
---

# LLM evaluations

## Purpose

Make AI quality measurable so changes are decided by evidence.

**Use when:** any AI feature, prompt, retrieval or model change.

**Not for:** evaluating this repository's agents (`agent-evaluation`).

## Inputs

- Task definition, labelled examples, failure reports.

## Outputs

- Eval suite, baseline, comparison report.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "llm evaluations"` for prior decisions, patterns and anti-patterns.
- [AI feature review checklist](../../../vectora-kit/checklists/ai-feature-review.md)
- [Evals directory](../../../vectora-kit/evals/README.md)

## Steps

1. **Dataset.** Collect representative and adversarial cases; label expected outcomes.
   Done when dataset versioned.
2. **Scoring.** Deterministic checks where possible; calibrated model graders otherwise.
   Done when grader agreement with humans checked.
3. **Baseline.** Score current system: quality, latency, cost.
   Done when baseline recorded.
4. **Gate.** Compare changes on the same set; block regressions.
   Done when gate in CI.

## Best practices

- Grow the set from production failures.
- Report variance across runs.

## Common mistakes

- Evaluating on examples used in the prompt.
- Single-run comparisons.

## Example

Summarizer: 200 tickets, faithfulness by grader validated on 50 human labels (agreement 0.9); new prompt +4pp, cost -20%.

## Reusable prompt

```text
Apply the LLM evaluations skill (.agents/skills/llm-evaluations/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Build the eval set and scoring, record the baseline and compare the change on quality, latency and cost.
Return: Eval suite, baseline, comparison report..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
