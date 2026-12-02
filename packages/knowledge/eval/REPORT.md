# VX-5 spike: embedding providers

Task: [VX-5](https://app.notion.com/p/4280271f008881a995e3f989308ca2ea). Decisions: spec v0.4 §3, §5, Q10; [VX-ADR-14](https://app.notion.com/p/4280271f008881828e3ff8244c542eab) (embeddings off by default, measure local models on a golden set); storage proposed in [VX-ADR-27](https://app.notion.com/p/42a0271f008881e8986fcf4ef3971b5c) (Proposed). Date: 2026-12-02.

## Summary

- One adapter interface (`EmbeddingProvider`) with two HTTP providers on plain `fetch`: Ollama (`/api/embed`) and OpenAI-compatible (`/embeddings`), plus `off`. No new dependencies.
- **Recommended default model for the Ollama wizard: `embeddinggemma`** (768 dimensions). It is the only one of the three that handles Russian, Ukrainian and cross-language queries: nDCG@10 0.920 against 0.524 for FTS alone. Its license (Gemma Terms of Use) needs review before it becomes the default: see open questions.
- `nomic-embed-text` and `all-minilm` are English-only models and barely beat FTS on this mixed-language set (nDCG@10 0.544 and 0.462).
- Plain RRF (k = 60, top 50 from each side) **hurts** a strong vector model: embeddinggemma drops from 0.920 to 0.657, worst on cross-language queries (0.903 → 0.330). Halving the FTS weight barely helps (0.674). Tuning the hybrid is a retrieval question for its own task, not a provider question.
- Storage and reindexing with embedding sets and a partial HNSW index per set work on the shipped pgvector 0.8.7 / PG 19 (prototype test, VX-ADR-27).

## Machine

AMD Ryzen 5 7500F (6 cores, 12 threads), 32 GB RAM, NVIDIA GeForce RTX 4060 Ti 8 GB (driver 610.88), Windows 11 Pro 10.0.26300, Docker Desktop (VM: 12 CPUs, 15.5 GB). Ollama 0.40.19 in the `ollama/ollama` container, two instances: one with the GPU (CUDA), one CPU-only. Node 26.13.1. Single run per configuration after a discarded first run (see "Variance").

## Quality

Golden set: 239 synthetic chunks (133 EN, 79 RU, 27 UK; docs, ADRs, issues of a made-up product) and 60 judged queries (36 EN, 17 RU, 7 UK; 15 lexical, 26 paraphrase, 19 cross-lingual); `eval/fixtures`. Vector = exact cosine over all chunks; hybrid = RRF of the FTS and vector top 50. FTS baseline: chunks stemmed with the config of their language (english, russian; simple for Ukrainian), query words OR-ed, ranked with `ts_rank_cd`. Quality was identical on GPU and CPU.

| Mode   | Model              | Recall@5  | Recall@10 | MRR@10    | nDCG@10   |
| ------ | ------------------ | --------- | --------- | --------- | --------- |
| FTS    | —                  | 0.501     | 0.618     | 0.614     | 0.524     |
| vector | nomic-embed-text   | 0.514     | 0.556     | 0.689     | 0.544     |
| hybrid | nomic-embed-text   | 0.550     | 0.583     | 0.673     | 0.543     |
| vector | **embeddinggemma** | **0.906** | **0.956** | **0.960** | **0.920** |
| hybrid | embeddinggemma     | 0.667     | 0.756     | 0.737     | 0.657     |
| vector | all-minilm         | 0.465     | 0.494     | 0.548     | 0.462     |
| hybrid | all-minilm         | 0.553     | 0.600     | 0.615     | 0.520     |

For comparison only (not in the plan): RRF with the FTS list at weight 0.5 gives nDCG@10 0.567 (nomic), 0.674 (embeddinggemma), 0.544 (all-minilm).

nDCG@10 by query type:

| Mode   | Model            | Lexical | Paraphrase | Cross-lingual |
| ------ | ---------------- | ------- | ---------- | ------------- |
| FTS    | —                | 0.824   | 0.585      | 0.203         |
| vector | nomic-embed-text | 0.796   | 0.622      | 0.237         |
| hybrid | nomic-embed-text | 0.821   | 0.628      | 0.207         |
| vector | embeddinggemma   | 0.987   | 0.894      | 0.903         |
| hybrid | embeddinggemma   | 0.905   | 0.752      | 0.330         |
| vector | all-minilm       | 0.642   | 0.534      | 0.221         |
| hybrid | all-minilm       | 0.770   | 0.599      | 0.214         |

Why the hybrid falls behind: RRF rewards agreement between the lists. An OR-ed FTS query finds something for almost every query, and a chunk that is 3rd in FTS and 8th by vector (1/63 + 1/68 ≈ 0.031) outscores the right answer that is 1st by vector only (1/61 ≈ 0.016). With a weak FTS (cross-language queries) this fills the top with look-alikes. Options to test in the retrieval task: shorter FTS lists, stricter FTS matching (AND, `websearch_to_tsquery`), dropping FTS hits with a low rank score, or a per-query switch when FTS finds little.

## Speed

Corpus embedded as documents in batches of 64 (warm-up batch not timed); queries embedded one by one.

| Ollama | Model            | Dim | Chunks/s | Corpus, s | Query p50, ms | Query p95, ms |
| ------ | ---------------- | --- | -------- | --------- | ------------- | ------------- |
| GPU    | nomic-embed-text | 768 | 134.3    | 1.8       | 8.7           | 14.7          |
| GPU    | embeddinggemma   | 768 | 95.1     | 2.5       | 10.8          | 19.0          |
| GPU    | all-minilm       | 384 | 198.7    | 1.2       | 5.7           | 9.0           |
| CPU    | nomic-embed-text | 768 | 16.6     | 14.4      | 17.5          | 35.6          |
| CPU    | embeddinggemma   | 768 | 29.7     | 8.0       | 15.7          | 18.4          |
| CPU    | all-minilm       | 384 | 96.8     | 2.5       | 6.4           | 9.7           |

Model memory as Ollama reports it (`ollama ps`, CPU): all-minilm 49 MB, nomic-embed-text 389 MB, embeddinggemma 692 MB. Context: all-minilm 256 tokens (longer chunks are cut with `truncate: true`), nomic-embed-text and embeddinggemma 2048.

On CPU, embeddinggemma indexes about 30 chunks a second: 10,000 chunks in about 6 minutes, and query latency stays under 20 ms. That is acceptable for the background queue without a GPU.

**Variance.** The very first run had nomic-embed-text on GPU at 23 chunks/s with a query p95 of 946 ms; the warm-up then embedded a single text. With a full-batch warm-up, the two later runs gave 138 and 134 chunks/s and a p95 of 11–15 ms. The numbers above are from the last run. One run per configuration: treat differences under ~10 % as noise.

## BYOK adapter

- Unit tests run the OpenAI-compatible provider against a fake server on `node:http`: deterministic vectors, shuffled `data` order, `dimensions`, 429 with `Retry-After`, 5xx, a hanging request (timeout), a reset connection, a redirect to the metadata address, a wrong dimension, an oversized response, and a 401 whose body echoes the key and the input.
- Against Ollama's own `/v1/embeddings`, the same adapter returns the same vectors as the native `/api/embed` for all three models (minimum cosine 0.99999998 over 10 queries).

## Interface

`packages/knowledge/src/lib/embeddings`:

```ts
interface EmbeddingProvider {
  readonly id: string;        // `<kind>/<model>/<dimension>`: the embedding space
  readonly dimension: number;
  embed(texts: readonly string[], inputType: 'document' | 'query', signal?: AbortSignal): Promise<Float32Array[]>;
}
type EmbeddingsConfig =
  | { provider: 'off' }
  | { provider: 'ollama'; baseUrl: string; model: string }
  | { provider: 'openai-compatible'; baseUrl: string; model: string; apiKeyRef?: string; dimensions?: number };
createEmbeddingProvider(config, options?): Promise<EmbeddingProvider | null>; // null when off
```

- `createEmbeddingProvider` sends one probe request: endpoint, key and model are checked and the dimension is learned at setup (the wizard's "test connection"). `expectDimension` fails at startup if the model behind an existing set changed size.
- Prefixes for asymmetric models by name: nomic (`search_document:` / `search_query:`), e5 (`passage:` / `query:`), embeddinggemma (`title: none | text:` / `task: search result | query:`), mxbai and bge-en (query instruction).
- Vectors are checked (count, finite numbers, non-zero) and L2-normalized. A vector of another dimension than the provider's is an `EmbeddingDimensionError`, without retries.
- Batches of at most 64 texts and 64,000 characters; a longer single text goes alone.
- HTTP: 30 s timeout per attempt; up to 3 retries only on 429, 5xx, network errors and timeouts, exponential backoff with jitter (500 ms doubling, capped at 8 s) or `Retry-After` (capped at 60 s); other 4xx fail at once; caller `AbortSignal` stops without retrying; redirects are not followed; responses over 64 MB are refused.

## Security

**SSRF** (spec §6). The base URL is set by an instance admin, so it is its own allowlist for loopback and private networks; checked before every attempt, every resolved address must pass:

| Address                                                                                                                                                                                          | Policy                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| link-local and cloud metadata: 169.254.0.0/16, fe80::/10, fd00:ec2::254, 100.100.100.200, 168.63.129.16; unspecified, multicast, reserved, broadcast; the same inside IPv4-mapped and NAT64 IPv6 | always denied                                        |
| loopback, 10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7                                                                                                                                       | allowed over http or https (Ollama, vLLM in the LAN) |
| anything else                                                                                                                                                                                    | https only                                           |

Also: only http and https; no credentials in the URL; decimal, octal and hex IPv4 forms are normalized by the URL parser before the check; redirects are not followed.

Known limitation: the host is resolved by the check and again by `fetch`. A DNS answer that changes in between (DNS rebinding) is not caught. Pinning the checked address needs a custom undici dispatcher, which is a new dependency (ADR).

**BYOK key.** Read only from `VECTORA_EMBEDDINGS_*` environment variables or the file named by `<name>_FILE`; `apiKeyRef` cannot name anything else, so the config cannot send `DATABASE_URL` or another secret as a Bearer token. Multi-line keys are refused. The key travels only in the `Authorization` header. Error messages carry the endpoint (origin and path, no query string), the HTTP status and a provider error code matching `[A-Za-z0-9_.-]{1,64}`, never headers, the request body or free text from the response.

## Storage and reindexing

Proposed in [VX-ADR-27](https://app.notion.com/p/42a0271f008881e8986fcf4ef3971b5c): `embedding_set` per provider + model + dimension; `knowledge_embedding(set_id, chunk_id, embedding vector)` without a fixed dimension; a partial HNSW index per set on `(embedding::vector(N))` (`halfvec(N)` for 2001–4000 dimensions; more is an error with a hint to set `dimensions`); `source_version.set_id`. Reindex: new set `building` → backfill through the queue while new chunks are written to both sets → `CREATE INDEX CONCURRENTLY` → switch `active` in one transaction → drop the old set after a pause. Prototype: `src/lib/embeddings/storage-prototype.sql.ts` and `storage.integration.spec.ts`.

Queues (pg-boss, `apps/server`, not built in this spike):

- **`knowledge.embed`**, payload `{ versionId }`: enqueued in the transaction that creates a source version (outbox). Loads the version's chunks, embeds them as documents for the active set and, during a reindex, for the building set too; writes the vectors and `source_version.set_id`. Idempotent: re-running replaces the vectors of that version in that set. Concurrency 1–2 per worker, so indexing cannot starve other queues; a dimension error fails the job without retries and marks the set as needing a reindex.
- **`knowledge.reindex`**, payload `{ setId, afterVersionId }`: processes the next batch of current versions whose `set_id` is not `setId`, then enqueues itself with the last processed id; singleton per set. When no versions are left, builds the index (`CREATE INDEX CONCURRENTLY`, outside a transaction), switches the active set and schedules `knowledge.retire_set` after the pause. Progress = done / all current versions, shown on the admin search page.
- Retries: the HTTP adapter already retries transient failures within a job; pg-boss retries a failed job up to 3 times with backoff; jobs that exhaust retries go to the dead-letter queue.

## How to reproduce

```bash
docker run -d --gpus all -p 127.0.0.1:11434:11434 -v ollama:/root/.ollama ollama/ollama   # drop --gpus all for CPU
docker exec <container> ollama pull nomic-embed-text   # likewise embeddinggemma, all-minilm
pnpm nx run knowledge:bench                             # BENCH_OLLAMA="gpu=http://127.0.0.1:11434,cpu=http://127.0.0.1:11435"
```

Results: `eval/results/2026-12-02.json`. The bench is manual and not part of CI or `pnpm verify`.

## Limitations of this evaluation

- The golden set is small (239 chunks, 60 queries), synthetic and written by one author together with its judgements: absolute numbers are optimistic, the ranking between models is what matters. The same author writing chunks and queries can make paraphrases easier than real ones.
- The FTS baseline is an approximation; the product's FTS configuration is decided in its own task.
- Speed is from one desktop machine and Docker Desktop on Windows; a VPS without a GPU will be slower than the CPU column here.

## Open questions

1. License of embeddinggemma (Gemma Terms of Use, with a prohibited-use policy) for a model the wizard recommends by default; the alternatives with permissive licenses (nomic-embed-text, all-minilm: Apache-2.0) are much weaker on RU/UK. Candidates to measure: multilingual-e5-small/base, bge-m3 (MIT), snowflake-arctic-embed2.
2. Hybrid ranking: plain RRF loses to the vector alone for a multilingual model; tune it in the retrieval task (see "Quality").
3. FTS for Russian and Ukrainian: per-language configs, and Ukrainian has no stemmer in Postgres.
4. DNS rebinding: pin the checked address (undici dispatcher, new dependency, ADR) for embeddings and URL ingest alike.
5. Chunk size against model context: all-minilm reads 256 tokens; the chunker should know the model's limit.
6. Ollama's model digest: a model updated under the same tag changes vectors without changing the dimension; record the digest in `embedding_set` and offer a reindex when it changes.
