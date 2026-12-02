import { EmbeddingError } from './errors.js';
import type { EmbeddingInputType } from './types.js';

export interface InputPrefixes {
  document: string;
  query: string;
}

const NONE: InputPrefixes = { document: '', query: '' };

/**
 * Asymmetric retrieval models are trained with a prefix that says whether a text is a passage or
 * a search query; without it their quality drops. Matched on the model name, so the same table
 * serves Ollama tags (`nomic-embed-text:v1.5`) and Hugging Face names behind an OpenAI-compatible
 * server (`intfloat/multilingual-e5-large`).
 */
const PREFIXES: [RegExp, InputPrefixes][] = [
  [
    /nomic-embed-text/i,
    { document: 'search_document: ', query: 'search_query: ' },
  ],
  [
    /(^|[/:-])(multilingual-)?e5-/i,
    { document: 'passage: ', query: 'query: ' },
  ],
  [
    /embeddinggemma/i,
    {
      document: 'title: none | text: ',
      query: 'task: search result | query: ',
    },
  ],
  [
    /mxbai-embed-large|bge-(small|base|large)-en/i,
    {
      document: '',
      query: 'Represent this sentence for searching relevant passages: ',
    },
  ],
];

export function prefixesFor(model: string): InputPrefixes {
  return PREFIXES.find(([pattern]) => pattern.test(model))?.[1] ?? NONE;
}

export function withPrefix(
  texts: readonly string[],
  inputType: EmbeddingInputType,
  prefixes: InputPrefixes,
): string[] {
  const prefix = prefixes[inputType];
  return prefix ? texts.map((t) => prefix + t) : [...texts];
}

export interface BatchLimits {
  /** Texts per request. */
  maxItems: number;
  /** Characters per request; a single longer text still goes alone. */
  maxChars: number;
}

export const DEFAULT_BATCH_LIMITS: BatchLimits = {
  maxItems: 64,
  maxChars: 64_000,
};

/** Splits texts into consecutive batches within the limits, keeping their order. */
export function toBatches(
  texts: readonly string[],
  limits: BatchLimits = DEFAULT_BATCH_LIMITS,
): string[][] {
  const batches: string[][] = [];
  let current: string[] = [];
  let chars = 0;
  for (const text of texts) {
    if (
      current.length > 0 &&
      (current.length >= limits.maxItems ||
        chars + text.length > limits.maxChars)
    ) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(text);
    chars += text.length;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

/** Checks the raw vector and scales it to unit length, so cosine = dot product everywhere. */
export function l2Normalize(raw: unknown, expected: number): Float32Array {
  if (!Array.isArray(raw)) {
    throw new EmbeddingError(
      'The embeddings response holds something other than a vector.',
      'bad-response',
    );
  }
  if (raw.length !== expected) {
    // Signalled separately by the caller (EmbeddingDimensionError); here only for safety.
    throw new EmbeddingError(
      `Expected a vector of ${expected} numbers, got ${raw.length}.`,
      'dimension',
    );
  }
  let sum = 0;
  for (const value of raw) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new EmbeddingError(
        'The embeddings response holds a vector with a value that is not a finite number.',
        'bad-response',
      );
    }
    sum += value * value;
  }
  const norm = Math.sqrt(sum);
  if (norm === 0) {
    throw new EmbeddingError(
      'The embeddings response holds a zero vector, which has no direction to compare.',
      'bad-response',
    );
  }
  const out = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = (raw[i] as number) / norm;
  return out;
}
