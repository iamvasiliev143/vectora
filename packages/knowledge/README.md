# knowledge

Ingest, chunking, retrieval and evaluation for Vectora OS knowledge search (spec v0.4 §4.1).

- `src/lib/embeddings` — the embedding provider adapter: `createEmbeddingProvider` for `off`, Ollama and OpenAI-compatible APIs (BYOK), with the SSRF policy for the base URL, retries, batching, normalization and the pgvector storage helpers (VX-ADR-27).
- `src/lib/eval` — retrieval metrics (recall@k, MRR, nDCG, RRF).
- `src/testing` — test helpers, not part of the build: a fake OpenAI-compatible server, the golden-set loader and the storage prototype SQL.
- `eval/` — the golden set (`fixtures`), the manual benchmark (`pnpm nx run knowledge:bench`, needs Ollama and Docker; not run in CI) and the VX-5 report ([REPORT.md](eval/REPORT.md)).

Tests: `pnpm nx test knowledge` (unit tests and a Testcontainers test of the storage prototype; Docker required).
