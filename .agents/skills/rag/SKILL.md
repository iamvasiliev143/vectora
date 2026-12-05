---
name: rag
description: RAG — ingestion and chunking strategies, metadata, embeddings, hybrid retrieval (BM25 + vectors), reranking, query rewriting, context assembly with citations, permission filtering, freshness, retrieval and answer evaluation (recall@k, MRR, faithfulness). Use to build or tune RAG (RAG, retrieval, chunking, embeddings, reranking, grounding, citations).
metadata:
  category: ai
---

# Retrieval-augmented generation

## Purpose

Ground model answers in the right, permitted sources with citations.

**Use when:** question answering over documents or knowledge.

**Not for:** model fine-tuning.

## Inputs

- Corpus, questions, permission model.

## Outputs

- Pipeline design, eval report.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "retrieval-augmented generation"` for prior decisions, patterns and anti-patterns.
- [RAG review checklist](../../../vectora-kit/checklists/rag-review.md)
- [AI feature review checklist](../../../vectora-kit/checklists/ai-feature-review.md)

## Steps

1. **Ingest.** Chunk by structure; keep metadata (source, date, ACL).
   Done when chunks are self-contained.
2. **Retrieve.** Hybrid retrieval + reranker; filter by caller permissions before ranking output.
   Done when no unauthorized chunks.
3. **Assemble.** Cite sources; instruct to answer only from context or say unknown.
   Done when answers cite.
4. **Evaluate.** Separate retrieval metrics and answer faithfulness on a labelled set.
   Done when both measured.

## Best practices

- Evaluate retrieval before tuning prompts.
- Deduplicate versions; prefer fresh documents.

## Common mistakes

- Fixed-size chunks splitting tables.
- Filtering permissions after generation.

## Example

Policy assistant: recall@5 0.71 → 0.88 with hybrid + reranker; faithfulness 0.94.

## Reusable prompt

```text
Apply the Retrieval-augmented generation skill (.agents/skills/rag/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Design ingestion, retrieval with permission filtering, context assembly and an evaluation set for the RAG feature.
Return: Pipeline design, eval report..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
