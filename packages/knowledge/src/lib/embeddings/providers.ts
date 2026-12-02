import { EmbeddingDimensionError, EmbeddingError } from './errors.js';
import { postJson, type HttpOptions } from './http.js';
import {
  DEFAULT_BATCH_LIMITS,
  l2Normalize,
  prefixesFor,
  toBatches,
  withPrefix,
  type BatchLimits,
  type InputPrefixes,
} from './text.js';
import type { EmbeddingInputType, EmbeddingProvider } from './types.js';

/** Sends one batch, returns one raw vector per text in the same order. */
export type BatchRequest = (
  texts: string[],
  signal?: AbortSignal,
) => Promise<unknown[]>;

export interface HttpProviderOptions {
  http?: HttpOptions;
  batch?: BatchLimits;
}

/**
 * Shared behaviour of every HTTP provider: model prefixes, batching, dimension check (no retry:
 * a wrong size is a configuration error, not a transient one) and L2 normalization.
 */
export class BatchingEmbeddingProvider implements EmbeddingProvider {
  readonly id: string;
  private readonly prefixes: InputPrefixes;

  constructor(
    kind: string,
    readonly model: string,
    readonly dimension: number,
    private readonly request: BatchRequest,
    private readonly batch: BatchLimits = DEFAULT_BATCH_LIMITS,
  ) {
    this.id = `${kind}/${model}/${dimension}`;
    this.prefixes = prefixesFor(model);
  }

  async embed(
    texts: readonly string[],
    inputType: EmbeddingInputType,
    signal?: AbortSignal,
  ): Promise<Float32Array[]> {
    const out: Float32Array[] = [];
    for (const batch of toBatches(
      withPrefix(texts, inputType, this.prefixes),
      this.batch,
    )) {
      const raw = await this.request(batch, signal);
      if (raw.length !== batch.length) {
        throw new EmbeddingError(
          `Asked for ${batch.length} embeddings, got ${raw.length}.`,
          'bad-response',
        );
      }
      for (const vector of raw) {
        // Not a vector at all (null, a base64 string): a broken response, not a model change.
        if (!Array.isArray(vector)) {
          throw new EmbeddingError(
            'The embeddings response holds something other than a vector (expected an array of numbers).',
            'bad-response',
          );
        }
        const length = vector.length;
        if (length !== this.dimension) {
          throw new EmbeddingDimensionError(
            `The model ${this.model} returned vectors of ${length} dimensions, but this embedding set ` +
              `has ${this.dimension}. The model behind the endpoint changed: start a reindex into a new ` +
              'embedding set instead of mixing vectors.',
          );
        }
        out.push(l2Normalize(vector, this.dimension));
      }
    }
    return out;
  }
}

/** Ollama native API: `POST /api/embed`; `truncate` cuts texts longer than the model's context. */
export function ollamaRequest(
  baseUrl: string,
  model: string,
  http?: HttpOptions,
): BatchRequest {
  return async (texts, signal) => {
    const body = (await postJson(
      {
        baseUrl,
        path: '/api/embed',
        body: { model, input: texts, truncate: true },
        signal,
      },
      http,
    )) as { embeddings?: unknown };
    if (!Array.isArray(body?.embeddings)) {
      throw new EmbeddingError(
        'The Ollama response has no "embeddings" array.',
        'bad-response',
      );
    }
    return body.embeddings as unknown[];
  };
}

/**
 * OpenAI-compatible API (OpenAI, Azure-style gateways, vLLM, LM Studio, Ollama's `/v1`):
 * `POST {base}/embeddings`. Items carry an `index`, and the order is not guaranteed.
 */
export function openAiCompatibleRequest(
  baseUrl: string,
  model: string,
  options: { apiKey?: string; dimensions?: number; http?: HttpOptions },
): BatchRequest {
  return async (texts, signal) => {
    const body = (await postJson(
      {
        baseUrl,
        path: '/embeddings',
        body: {
          model,
          input: texts,
          encoding_format: 'float',
          ...(options.dimensions ? { dimensions: options.dimensions } : {}),
        },
        headers: options.apiKey
          ? { authorization: `Bearer ${options.apiKey}` }
          : {},
        signal,
      },
      options.http,
    )) as { data?: unknown };
    if (!Array.isArray(body?.data)) {
      throw new EmbeddingError(
        'The embeddings response has no "data" array.',
        'bad-response',
      );
    }
    const items = body.data as { index?: unknown; embedding?: unknown }[];
    const ordered: unknown[] = new Array<unknown>(texts.length);
    for (const item of items) {
      const index = item?.index;
      if (
        typeof index !== 'number' ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= texts.length ||
        ordered[index] !== undefined
      ) {
        throw new EmbeddingError(
          'The embeddings response has a missing, repeated or out-of-range "index".',
          'bad-response',
        );
      }
      ordered[index] = item.embedding;
    }
    if (items.length !== texts.length) {
      throw new EmbeddingError(
        `Asked for ${texts.length} embeddings, got ${items.length}.`,
        'bad-response',
      );
    }
    return ordered;
  };
}
