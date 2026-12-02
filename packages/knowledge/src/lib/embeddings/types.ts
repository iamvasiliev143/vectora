/**
 * Embeddings are a derived index (spec §3, VX-ADR-14): search works without them (FTS only), and
 * `createEmbeddingProvider` returns `null` when they are off.
 */

/** What a text is embedded for: some models expect a different prefix for each (nomic, e5). */
export type EmbeddingInputType = 'document' | 'query';

export interface EmbeddingProvider {
  /**
   * The embedding space: `<kind>/<model>/<dimension>`. Vectors with different ids never mix in
   * one index; a new id means a reindex into a new embedding set.
   */
  readonly id: string;
  readonly dimension: number;
  /** One L2-normalized vector per text, in the same order. */
  embed(
    texts: readonly string[],
    inputType: EmbeddingInputType,
    signal?: AbortSignal,
  ): Promise<Float32Array[]>;
}

export interface OllamaEmbeddingsConfig {
  provider: 'ollama';
  /** e.g. `http://127.0.0.1:11434` or `http://ollama:11434`. */
  baseUrl: string;
  model: string;
}

export interface OpenAiCompatibleEmbeddingsConfig {
  provider: 'openai-compatible';
  /** The API root that `/embeddings` is appended to, e.g. `https://api.openai.com/v1`. */
  baseUrl: string;
  model: string;
  /**
   * Name of the environment variable that holds the API key (BYOK): the key itself is never part
   * of the config. Only `VECTORA_EMBEDDINGS_API_KEY` or names starting with
   * `VECTORA_EMBEDDINGS_`; `<name>_FILE` may point to a file instead. Omit for servers without a key.
   */
  apiKeyRef?: string;
  /** Asks the model for shorter vectors (OpenAI text-embedding-3, Matryoshka models). */
  dimensions?: number;
}

export type EmbeddingsConfig =
  | { provider: 'off' }
  | OllamaEmbeddingsConfig
  | OpenAiCompatibleEmbeddingsConfig;
