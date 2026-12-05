# Checklist: RAG review

Owner: `ai-engineer` · Used in: rag-feature workflow

## When to use

Any retrieval-augmented feature or knowledge search.

## Checklist

### Ingestion

- [ ] Chunking respects document structure; metadata includes source, date, ACL.
- [ ] Duplicates and outdated versions handled.

### Retrieval

- [ ] Retrieval metrics (recall@k, MRR) measured on a labelled set.
- [ ] Permission filtering applied before results reach the model — tested with two users.
- [ ] Hybrid retrieval or reranking justified by evals.

### Generation

- [ ] Answers cite sources; "unknown" when context is insufficient.
- [ ] Faithfulness measured; retrieved text treated as untrusted.

### Operations

- [ ] Re-index and re-embed procedure documented.
- [ ] Freshness SLA for sources defined.

## Evidence

Eval report and review notes linked from the PR.
