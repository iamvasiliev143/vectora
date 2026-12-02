import { resolveApiKey, type ApiKeySource } from './api-key.js';
import { EmbeddingDimensionError, EmbeddingError } from './errors.js';
import {
  BatchingEmbeddingProvider,
  ollamaRequest,
  openAiCompatibleRequest,
  type BatchRequest,
  type HttpProviderOptions,
} from './providers.js';
import { embeddingStorage } from './storage.js';
import { withPrefix, prefixesFor } from './text.js';
import type { EmbeddingProvider, EmbeddingsConfig } from './types.js';

export interface CreateProviderOptions
  extends HttpProviderOptions, ApiKeySource {
  /**
   * The dimension of the embedding set this provider must feed (from the database). A model that
   * now answers with another size fails here, at startup, instead of on the first write.
   */
  expectDimension?: number;
  /** Cancels the probe request (shutdown while the endpoint hangs). */
  signal?: AbortSignal;
}

/** Model names as Ollama tags and Hugging Face ids use them; nothing that could break a URL or log. */
const MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,199}$/;
/** A fixed text: the probe learns the dimension and checks the endpoint, key and model. */
const PROBE_TEXT = 'dimension probe';

function assertModel(model: unknown): asserts model is string {
  if (typeof model !== 'string' || !MODEL.test(model)) {
    throw new EmbeddingError(
      'The embeddings model name is empty or has characters a model name cannot have.',
      'config',
    );
  }
}

function assertBaseUrl(baseUrl: unknown): asserts baseUrl is string {
  if (
    typeof baseUrl !== 'string' ||
    baseUrl.length === 0 ||
    baseUrl.length > 2048
  ) {
    throw new EmbeddingError('The embeddings base URL is missing.', 'config');
  }
}

async function probeDimension(
  request: BatchRequest,
  model: string,
  signal?: AbortSignal,
): Promise<number> {
  const [vector] = await request(
    withPrefix([PROBE_TEXT], 'document', prefixesFor(model)),
    signal,
  );
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new EmbeddingError(
      'The embeddings endpoint returned no vector for a test text.',
      'bad-response',
    );
  }
  return vector.length;
}

/**
 * Builds the configured provider and checks it with one short request: endpoint reachable, key
 * accepted, model present, dimension known and storable. `off` returns `null`: search then runs
 * on FTS only.
 */
export async function createEmbeddingProvider(
  config: EmbeddingsConfig,
  options: CreateProviderOptions = {},
): Promise<EmbeddingProvider | null> {
  let kind: string;
  let request: BatchRequest;
  let requested: number | undefined;

  switch (config.provider) {
    case 'off':
      return null;
    case 'ollama':
      assertBaseUrl(config.baseUrl);
      assertModel(config.model);
      kind = 'ollama';
      request = ollamaRequest(config.baseUrl, config.model, options.http);
      break;
    case 'openai-compatible': {
      assertBaseUrl(config.baseUrl);
      assertModel(config.model);
      if (config.dimensions !== undefined) {
        embeddingStorage(config.dimensions);
        requested = config.dimensions;
      }
      const apiKey =
        config.apiKeyRef === undefined
          ? undefined
          : await resolveApiKey(config.apiKeyRef, options);
      kind = 'openai-compatible';
      request = openAiCompatibleRequest(config.baseUrl, config.model, {
        apiKey,
        dimensions: config.dimensions,
        http: options.http,
      });
      break;
    }
    default:
      throw new EmbeddingError(
        `Unknown embeddings provider "${String((config as { provider?: unknown }).provider).slice(0, 32)}".`,
        'config',
      );
  }

  const dimension = await probeDimension(request, config.model, options.signal);
  if (requested !== undefined && dimension !== requested) {
    throw new EmbeddingDimensionError(
      `Asked ${config.model} for ${requested} dimensions, got ${dimension}: the endpoint ignores ` +
        '"dimensions" for this model. Remove it or pick a model that supports it.',
    );
  }
  if (
    options.expectDimension !== undefined &&
    dimension !== options.expectDimension
  ) {
    throw new EmbeddingDimensionError(
      `The embedding set has ${options.expectDimension} dimensions, but ${config.model} now returns ` +
        `${dimension}. Start a reindex into a new embedding set instead of mixing vectors.`,
    );
  }
  // Fails with a hint to set "dimensions" when the vectors are too long to index.
  embeddingStorage(dimension);
  return new BatchingEmbeddingProvider(
    kind,
    config.model,
    dimension,
    request,
    options.batch,
  );
}
