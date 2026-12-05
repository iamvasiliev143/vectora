# Workflow: AI feature

## Purpose

Ship an AI-powered feature that is measured by evals, guarded against misuse and affordable.

## Trigger

A PRD that includes LLM or ML behaviour.

Keywords: ai, llm, gpt, claude, model, prompt, chatbot, assistant, summarize, classify, generate, agentic.

## Actors

- `product-manager` — PRD with quality expectations
- `decision-analyst` — model options
- `ai-engineer` — feature implementation and evals; prompts and tool descriptions
- `security-architect` — AI threat model (injection, data leakage)
- `privacy-specialist` — data sent to providers
- `ai-evaluator` — eval methodology review
- `code-reviewer` — review
- Human owners — accept model ADR, quality thresholds, release

## Inputs

- PRD, labelled examples, cost and latency budgets.

## Sequence

```mermaid
flowchart LR
  S1["1. PRD with quality bar"]
  subgraph P2[parallel]
    S2["2. Eval set and baseline"]
    S3["3. Model comparison"]
    S4["4. AI threat model"]
    S5["5. Provider data review"]
  end
  subgraph P6[parallel]
    S6["6. Implement flow and guardrails"]
    S7["7. Prompts and tools"]
  end
  S8["8. Review eval method and results"]
  S9["9. Independent reviews"]
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S1 --> S5
  S2 --> S6
  S2 --> S7
  S3 --> S6
  S3 --> S7
  S4 --> S6
  S4 --> S7
  S5 --> S6
  S5 --> S7
  S6 --> S8
  S7 --> S8
  S8 --> S9
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `product-manager` | PRD with quality bar | PRD + eval examples | Human approves thresholds |
| 2 (A) | `ai-engineer` | Eval set and baseline | eval suite | — |
| 3 (A) | `decision-analyst` | Model comparison | decision record | — |
| 4 (A) | `security-architect` | AI threat model | guardrail requirements | — |
| 5 (A) | `privacy-specialist` | Provider data review | data rules | — |
| 6 (B) | `ai-engineer` | Implement flow and guardrails | PR | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 7 (B) | `ai-engineer` | Prompts and tools | versioned prompts | — |
| 8 | `ai-evaluator` | Review eval method and results | eval report | Meets threshold |
| 9 | `code-reviewer` + `security-reviewer` | Independent reviews | reports | Human merge decision — merging to `main` is never done by an agent |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Eval set, model comparison, threat model and privacy review run in parallel (group A); implementation and prompt work in parallel against the agreed flow (group B).

## Checkpoints

- Eval baseline exists before implementation.
- Model ADR accepted by a human.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- `vectora-kit/checklists/ai-feature-review.md`
- `vectora-kit/checklists/prompt-review.md`
- Eval regression gate in CI.

## Escalation

- Quality below threshold → `product-manager` with options (scope, model, retrieval).

## Outputs and artifacts

- Eval suite and report, model decision record and ADR, guardrail tests, PRs, documentation.
