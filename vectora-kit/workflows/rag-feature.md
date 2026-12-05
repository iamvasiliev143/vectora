# Workflow: RAG feature

## Purpose

Ship grounded question answering over permitted sources with measured retrieval and answer quality.

## Trigger

A PRD for search or assistants over documents or knowledge.

Keywords: rag, retrieval, search over documents, knowledge base, embeddings, vector, semantic search, q&a.

## Actors

- `product-manager` — PRD and question set
- `decision-analyst` — store/search options
- `ai-engineer` — pipeline and evals
- `security-architect` — document permissions and injection
- `ai-evaluator` — eval review
- `code-reviewer` — review
- Human owners — accept thresholds and ADRs

## Inputs

- Corpus description, permission model, labelled questions.

## Sequence

```mermaid
flowchart LR
  S1["1. PRD and question set"]
  subgraph P2[parallel]
    S2["2. Retrieval store options"]
    S3["3. Permission and injection model"]
  end
  S4["4. Ingestion and retrieval"]
  S5["5. Answer generation with citations"]
  S6["6. Eval review"]
  S7["7. Reviews"]
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `product-manager` | PRD and question set | labelled questions | — |
| 2 (A) | `decision-analyst` | Retrieval store options | decision record | — |
| 3 (A) | `security-architect` | Permission and injection model | requirements | — |
| 4 | `ai-engineer` | Ingestion and retrieval | PR + retrieval metrics | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 5 | `ai-engineer` | Answer generation with citations | PR + faithfulness metrics | — |
| 6 | `ai-evaluator` | Eval review | eval report | Meets threshold |
| 7 | `code-reviewer` + `security-reviewer` | Reviews | reports | Human merge decision — merging to `main` is never done by an agent |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Store decision and security model in parallel (group A).

## Checkpoints

- Retrieval measured separately from answers.
- Permission filtering tested with two users.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- `vectora-kit/checklists/rag-review.md`

## Escalation

- Source systems lack usable permissions → `security-architect` and owner.

## Outputs and artifacts

- Pipeline, eval suite and report, decision record, reviews.
