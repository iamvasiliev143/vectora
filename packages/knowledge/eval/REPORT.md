# VX-5 spike: embedding providers

Task: [VX-5](https://app.notion.com/p/4280271f008881a995e3f989308ca2ea). Decisions: spec v0.4 §3, §5, Q10; [VX-ADR-14](https://app.notion.com/p/4280271f008881828e3ff8244c542eab) (embeddings off by default, measure local models on a golden set); storage proposed in [VX-ADR-27](https://app.notion.com/p/42a0271f008881e8986fcf4ef3971b5c) (Proposed). Date: 2026-12-02.

## Summary

- One adapter interface (`EmbeddingProvider`) with two HTTP providers on plain `fetch`: Ollama (`/api/embed`) and OpenAI-compatible (`/embeddings`), plus `off`. No new dependencies.
- **Recommended default model for the Ollama wizard: `embeddinggemma`** (768 dimensions). It is the only one of the three that handles Russian, Ukrainian and cross-language queries: nDCG@10 0.920 against 0.524 for FTS alone. Its license (Gemma Terms of Use) needs review before it becomes the default: see open questions.
- `nomic-embed-text` and `all-minilm` are English-only models. On this mixed-language set nomic only matches FTS (nDCG@10 0.544 against 0.524), and all-minilm is below it (0.462).
- Plain RRF (k = 60, top 50 from each side) **hurts** a strong vector model: embeddinggemma drops from 0.920 to 0.657, worst on cross-language queries (0.872 → 0.293). Halving the FTS weight barely helps (0.674). Tuning the hybrid is a retrieval question for its own task, not a provider question.
- Storage and reindexing with embedding sets and a partial HNSW index per set work on the shipped pgvector 0.8.7 / PG 19 (prototype test, VX-ADR-27).

## Machine

AMD Ryzen 5 7500F (6 cores, 12 threads), 32 GB RAM, NVIDIA GeForce RTX 4060 Ti 8 GB (driver 610.88), Windows 11 Pro 10.0.26300, Docker Desktop (VM: 12 CPUs, 15.5 GB). Ollama 0.40.19 in the `ollama/ollama` container, two instances: one with the GPU (CUDA), one CPU-only. Node 26.13.1. Quality is deterministic; speed comes from four runs (see "Variance").

## Quality

Golden set: 239 synthetic chunks (133 EN, 79 RU, 27 UK; docs, ADRs, issues of a made-up product) and 60 judged queries (36 EN, 17 RU, 7 UK; 14 lexical, 25 paraphrase, 21 cross-lingual: every answer graded 2 is in another language); `eval/fixtures`. Vector = exact cosine over all chunks; hybrid = RRF of the FTS and vector top 50. FTS baseline: chunks stemmed with the config of their language (english, russian; simple for Ukrainian), query words OR-ed, ranked with `ts_rank_cd`. Quality was identical on GPU and CPU.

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
| FTS    | —                | 0.836   | 0.665      | 0.148         |
| vector | nomic-embed-text | 0.810   | 0.690      | 0.193         |
| hybrid | nomic-embed-text | 0.836   | 0.701      | 0.159         |
| vector | embeddinggemma   | 0.986   | 0.923      | 0.872         |
| hybrid | embeddinggemma   | 0.898   | 0.827      | 0.293         |
| vector | all-minilm       | 0.666   | 0.586      | 0.179         |
| hybrid | all-minilm       | 0.781   | 0.668      | 0.170         |

**Changes to the golden set** (after the first review): q03, q27, q36 and q50 became `cross-lingual` and q31 and q53 `paraphrase`, so that `cross-lingual` always means every answer graded 2 is in another language (the spec checks it); the SMTP URL in `doc-notify-01` now has `<user>:<password>` placeholders. Overall metrics did not change; the per-type split did. Run 1 used the old types.

Why the hybrid falls behind: RRF rewards agreement between the lists. An OR-ed FTS query finds something for almost every query, and a chunk that is 3rd in FTS and 8th by vector (1/63 + 1/68 ≈ 0.031) outscores the right answer that is 1st by vector only (1/61 ≈ 0.016). With a weak FTS (cross-language queries) this fills the top with look-alikes. Options to test in the retrieval task: shorter FTS lists, stricter FTS matching (AND, `websearch_to_tsquery`), dropping FTS hits with a low rank score, or a per-query switch when FTS finds little.

## Speed

Corpus embedded as documents in batches of 64 (a warm-up batch is not timed); queries embedded one by one. Four runs with the same code; the range is min–max over them, "best" is the run with the GPU otherwise idle.

| Ollama | Model            | Dim | Chunks/s (range) | Chunks/s (best) | Query p50, ms (range) | Query p95, ms (range) |
| ------ | ---------------- | --- | ---------------- | --------------- | --------------------- | --------------------- |
| CPU    | nomic-embed-text | 768 | 13.3–16.6        | 16.6            | 17.5–27.3             | 35.6–57.5             |
| CPU    | embeddinggemma   | 768 | 21.2–29.7        | 29.7            | 15.7–22.0             | 18.4–36.1             |
| CPU    | all-minilm       | 384 | 62.7–96.8        | 96.8            | 6.4–8.6               | 9.7–14.5              |
| GPU    | nomic-embed-text | 768 | 40.4–134.3       | 134.3           | 8.7–22.8              | 14.7–35.9             |
| GPU    | embeddinggemma   | 768 | 21.0–95.1        | 95.1            | 10.8–42.1             | 19.0–74.4             |
| GPU    | all-minilm       | 384 | 53.4–198.7       | 198.7           | 5.7–22.1              | 9.0–35.4              |

Model memory as Ollama reports it (`ollama ps`, CPU): all-minilm 49 MB, nomic-embed-text 389 MB, embeddinggemma 692 MB. Context: all-minilm 256 tokens (longer chunks are cut with `truncate: true`), nomic-embed-text and embeddinggemma 2048.

On CPU, embeddinggemma indexes 21–30 chunks a second: 10,000 chunks in 6–8 minutes, with query latency of 16–22 ms (p50). That is acceptable for a background queue without a GPU, which is the usual self-hosted case.

**Variance.** The GPU was shared with other work on this desktop during the later runs (79 % utilization and 7.4 GB in use before a run started), so the GPU columns spread by up to 4×; take the best run as what an idle GPU does and the CPU columns as the planning numbers. The very first run, before the warm-up embedded a full batch, had nomic-embed-text on GPU at 23 chunks/s with a query p95 of 946 ms: that run is not counted. All four runs are committed: `eval/results/2026-12-02-run1.json` (the best run, idle GPU) to `run4.json`. Quality is the same in all four; the per-type numbers above are from run 2 onwards, after the query types were corrected (see "Changes to the golden set").

## BYOK adapter

- Unit tests run the OpenAI-compatible provider against a fake server on `node:http`: deterministic vectors, shuffled `data` order, `dimensions`, 429 with `Retry-After` in seconds and as an HTTP date, 5xx, a hanging request (timeout), a reset connection, a caller abort during the request and during the backoff pause, a redirect to the metadata address, a wrong dimension, a missing, repeated or out-of-range `index`, a `null` embedding, a 200 that is not JSON, an oversized response, a host that resolves to the metadata address before a retry, a host that briefly does not resolve, and a 401 whose body echoes the key and the input.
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
- HTTP: 30 s timeout per attempt; up to 3 retries only on 429, 5xx, network errors and timeouts, exponential backoff with jitter (500 ms doubling, capped at 8 s) or `Retry-After` (capped at 60 s); a `Retry-After` longer than 60 s fails at once (the job is retried later by the queue); other 4xx fail at once; a host that does not resolve is a network error and is retried; the DNS check shares the 30 s deadline; caller `AbortSignal` stops without retrying, also during the backoff pause; redirects are not followed; responses over 64 MB are refused. `createEmbeddingProvider` takes a `signal` for its probe.

## Security

**SSRF** (spec §6). The base URL is set by an instance admin, so it is its own allowlist for loopback and private networks; checked before every attempt, every resolved address must pass:

| Address                                                                                                                                                                                                                                                                                | Policy                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| link-local and cloud metadata: 169.254.0.0/16, fe80::/10, fd00:ec2::254, 100.100.100.200, 168.63.129.16, 192.0.0.0/24; unspecified, multicast, reserved, broadcast, site-local fec0::/10; Teredo 2001::/32 and local-use NAT64 64:ff9b:1::/48 (the IPv4 behind them cannot be checked) | always denied                                                                             |
| loopback, 10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7                                                                                                                                                                                                                             | allowed over http or https (Ollama, vLLM in the LAN)                                      |
| IPv4 inside IPv6 (mapped ::ffff:, SIIT ::ffff:0:, IPv4-compatible ::a.b.c.d, NAT64 64:ff9b::, 6to4 2002::/16)                                                                                                                                                                          | judged as that IPv4; a private IPv4 behind 6to4 or NAT64 needs https (it crosses a relay) |
| anything else                                                                                                                                                                                                                                                                          | https only                                                                                |

Also: only http and https; no credentials in the URL; decimal, octal and hex IPv4 forms are normalized by the URL parser before the check; redirects are not followed.

Known limitations:

- The host is resolved by the check and again by `fetch`. A DNS answer that changes in between (DNS rebinding) is not caught. Pinning the checked address needs a custom undici dispatcher, which is a new dependency (ADR).
- Node 26 `fetch` ignores `HTTP_PROXY` unless the operator sets `NODE_USE_ENV_PROXY=1` (or `--use-env-proxy`). With it, the proxy resolves the host itself, so the check does not bind the real destination (the same class as rebinding), and over http the key reaches the proxy in clear text. Do not set it for the Vectora process.

**BYOK key.** Read only from `VECTORA_EMBEDDINGS_*` environment variables or the file named by `<name>_FILE`; `apiKeyRef` cannot name anything else, so the config cannot send `DATABASE_URL` or another secret as a Bearer token. A key must be printable ASCII without spaces (no line breaks, tabs, NUL or non-ASCII). An `apiKeyRef` that is not a valid name is never quoted back, in case the admin pasted the key itself there. The key travels only in the `Authorization` header. Error messages carry the endpoint (origin and path, no query string), the HTTP status and a provider error code matching `[A-Za-z0-9_.-]{1,64}` that does not occur in a request header, never headers, the request body or free text from the response.

## Storage and reindexing

Proposed in [VX-ADR-27](https://app.notion.com/p/42a0271f008881e8986fcf4ef3971b5c): `embedding_set` per provider + model + dimension; `knowledge_embedding(set_id, chunk_id, embedding vector)` without a fixed dimension; a partial HNSW index per set on `(embedding::vector(N))` (`halfvec(N)` for 2001–4000 dimensions; more is an error with a hint to set `dimensions`); `source_version.set_id`. A trigger checks every written vector against its set's dimension, also while a set is building and has no index. Reindex: new set `building` → backfill through the queue while new chunks are written to both sets → `CREATE INDEX CONCURRENTLY` → the index must be valid (`embeddingIndexStateSql`; a failed or cancelled concurrent build leaves an INVALID index that `IF NOT EXISTS` skips, so it is dropped and built again) → switch `active` in one transaction → drop the old set after a pause. Prototype: `src/testing/storage-prototype.sql.ts` and `src/lib/embeddings/storage.integration.spec.ts`.

Queues (pg-boss, `apps/server`, not built in this spike):

- **`knowledge.embed`**, payload `{ versionId }`: enqueued in the transaction that creates a source version (outbox). Loads the version's chunks, embeds them as documents for the active set and, during a reindex, for the building set too; writes the vectors and `source_version.set_id`. Idempotent: re-running replaces the vectors of that version in that set. Concurrency 1–2 per worker, so indexing cannot starve other queues; a dimension error fails the job without retries and marks the set as needing a reindex; a malformed response (`bad-response`) does not.
- **`knowledge.reindex`**, payload `{ setId, afterVersionId }`: processes the next batch of current versions whose `set_id` is not `setId`, then enqueues itself with the last processed id; singleton per set. When no versions are left, builds the index (`CREATE INDEX CONCURRENTLY`, outside a transaction), checks that it is valid (drops and rebuilds an invalid one), switches the active set and schedules `knowledge.retire_set` after the pause. Progress = done / all current versions, shown on the admin search page.
- Retries: the HTTP adapter already retries transient failures within a job; pg-boss retries a failed job up to 3 times with backoff; jobs that exhaust retries go to the dead-letter queue.

## How to reproduce

```bash
docker run -d --gpus all -p 127.0.0.1:11434:11434 -v ollama:/root/.ollama ollama/ollama   # drop --gpus all for CPU
docker exec <container> ollama pull nomic-embed-text   # likewise embeddinggemma, all-minilm
pnpm nx run knowledge:bench                             # BENCH_OLLAMA="gpu=http://127.0.0.1:11434,cpu=http://127.0.0.1:11435"
```

Results: `eval/results/2026-12-02-run1.json` … `run4.json`. The bench is manual and not part of CI or `pnpm verify`.

## Limitations of this evaluation

- The golden set is small (239 chunks, 60 queries), synthetic and written by one author together with its judgements: absolute numbers are optimistic, the ranking between models is what matters. The same author writing chunks and queries can make paraphrases easier than real ones.
- The FTS baseline is an approximation; the product's FTS configuration is decided in its own task.
- Speed is from one desktop machine and Docker Desktop on Windows, with a GPU shared with other work; a VPS without a GPU will be slower than the CPU columns here.
- `pnpm nx test knowledge` now needs Docker (the storage prototype test), like `packages/db`; where integration tests run is decided in the CI task about Testcontainers.

## Open questions

1. License of embeddinggemma (Gemma Terms of Use, with a prohibited-use policy) for a model the wizard recommends by default; the alternatives with permissive licenses (nomic-embed-text, all-minilm: Apache-2.0) are much weaker on RU/UK. Candidates to measure: multilingual-e5-small/base, bge-m3 (MIT), snowflake-arctic-embed2.
2. Hybrid ranking: plain RRF loses to the vector alone for a multilingual model; tune it in the retrieval task (see "Quality").
3. FTS for Russian and Ukrainian: per-language configs, and Ukrainian has no stemmer in Postgres.
4. DNS rebinding: pin the checked address (undici dispatcher, new dependency, ADR) for embeddings and URL ingest alike.
5. Chunk size against model context: all-minilm reads 256 tokens; the chunker should know the model's limit.
6. Ollama's model digest: a model updated under the same tag changes vectors without changing the dimension; record the digest in `embedding_set` and offer a reindex when it changes.
