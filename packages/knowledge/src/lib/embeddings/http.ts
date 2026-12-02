import { EmbeddingError } from './errors.js';
import { assertAllowedBaseUrl, type Lookup } from './url-guard.js';

export interface HttpOptions {
  fetch?: typeof fetch;
  lookup?: Lookup;
  /** Per attempt. Default 30 s. */
  timeoutMs?: number;
  /** Retries after the first attempt, only on 429, 5xx, network errors and timeouts. Default 3. */
  maxRetries?: number;
  /** First backoff step; doubles per retry, with jitter. Default 500 ms. */
  backoffMs?: number;
  /** Largest response body read. Default 64 MB (64 texts × 4000 floats as JSON is ~5 MB). */
  maxResponseBytes?: number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
}

export interface PostJsonRequest {
  baseUrl: string;
  /** Appended to the base URL path, e.g. `/api/embed`. */
  path: string;
  body: unknown;
  /** The Authorization header goes here; headers never reach an error message. */
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

const RETRY_AFTER_CAP_MS = 60_000;
const BACKOFF_CAP_MS = 8_000;

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason as Error);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason as Error);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * `Retry-After` in (possibly fractional) seconds or as an HTTP date; `null` when absent or
 * unreadable, so the normal backoff applies. An HTTP date has letters (day and month names):
 * anything else, like "1.5x", is not handed to `Date.parse`, which reads odd strings as dates.
 */
export function retryAfterMs(
  value: string | null,
  now = Date.now(),
): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.round(Number(trimmed) * 1000);
  if (
    !/^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(
      trimmed,
    )
  ) {
    return null;
  }
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) return null;
  return Math.max(0, date - now);
}

/** Where the request went, for messages: no query string (a key may hide there), no userinfo. */
function describeEndpoint(url: URL): string {
  return `${url.origin}${url.pathname}`;
}

function joinPath(base: URL, path: string): URL {
  const url = new URL(base.href);
  url.pathname = `${url.pathname.replace(/\/+$/, '')}${path}`;
  return url;
}

/**
 * A provider's error code or type, if it looks like one; never free text from the body, and never
 * a value that appears in the Authorization header (an endpoint could echo the key back as a
 * "code").
 */
function errorCode(body: string, secrets: readonly string[]): string | null {
  try {
    const parsed = JSON.parse(body) as {
      error?: { code?: unknown; type?: unknown } | unknown;
    };
    const error = parsed.error as
      { code?: unknown; type?: unknown } | undefined;
    for (const candidate of [error?.code, error?.type]) {
      if (
        typeof candidate === 'string' &&
        /^[A-Za-z0-9_.-]{1,64}$/.test(candidate) &&
        !secrets.some((secret) => secret.includes(candidate))
      ) {
        return candidate;
      }
    }
  } catch {
    // Not JSON: say nothing about the body.
  }
  return null;
}

async function readCapped(response: Response, limit: number): Promise<string> {
  const declared = Number(response.headers.get('content-length'));
  if (declared > limit) {
    await response.body?.cancel();
    throw new EmbeddingError(
      `The embeddings response is larger than ${limit} bytes.`,
      'bad-response',
      response.status,
    );
  }
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new EmbeddingError(
        `The embeddings response is larger than ${limit} bytes.`,
        'bad-response',
        response.status,
      );
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

class Retryable extends Error {
  constructor(
    readonly error: EmbeddingError,
    readonly delayMs: number | null,
  ) {
    super(error.message);
  }
}

/**
 * POSTs JSON and returns the parsed response. Checks the base URL against the SSRF policy before
 * every attempt, does not follow redirects, and retries only what can succeed on a second try.
 */
export async function postJson(
  request: PostJsonRequest,
  options: HttpOptions = {},
): Promise<unknown> {
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 30_000;
  const maxRetries = options.maxRetries ?? 3;
  const backoffMs = options.backoffMs ?? 500;
  const maxBytes = options.maxResponseBytes ?? 64 * 1024 * 1024;
  const sleep = options.sleep ?? abortableSleep;
  const random = options.random ?? Math.random;

  for (let attempt = 0; ; attempt++) {
    try {
      return await attemptOnce();
    } catch (error) {
      if (!(error instanceof Retryable)) throw error;
      if (attempt >= maxRetries) throw error.error;
      if (error.delayMs !== null && error.delayMs > RETRY_AFTER_CAP_MS) {
        // The provider asks for a longer pause than a request should wait: give the job back.
        throw new EmbeddingError(
          `${error.error.message} It asks to retry after ${Math.round(error.delayMs / 1000)} s, longer than ${RETRY_AFTER_CAP_MS / 1000} s: not retried now.`,
          error.error.code,
          error.error.status,
        );
      }
      const backoff = Math.min(BACKOFF_CAP_MS, backoffMs * 2 ** attempt);
      const delay = error.delayMs ?? backoff / 2 + random() * (backoff / 2);
      await sleep(delay, request.signal);
    }
  }

  async function attemptOnce(): Promise<unknown> {
    request.signal?.throwIfAborted();
    // One deadline for the DNS check and the request.
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = request.signal
      ? AbortSignal.any([request.signal, timeout])
      : timeout;
    let base: URL;
    try {
      base = await assertAllowedBaseUrl(
        request.baseUrl,
        options.lookup,
        signal,
      );
    } catch (error) {
      if (request.signal?.aborted) throw request.signal.reason as Error;
      if (timeout.aborted) {
        throw new Retryable(
          new EmbeddingError(
            `Resolving the embeddings host took longer than ${Math.round(timeoutMs / 1000)} s.`,
            'timeout',
          ),
          null,
        );
      }
      // A name that does not resolve now may resolve on the next attempt; a denied one never will.
      if (error instanceof EmbeddingError && error.code === 'network') {
        throw new Retryable(error, null);
      }
      throw error;
    }
    const url = joinPath(base, request.path);
    const endpoint = describeEndpoint(url);

    let response: Response;
    try {
      response = await doFetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          ...request.headers,
        },
        body: JSON.stringify(request.body),
        redirect: 'manual',
        signal,
      });
    } catch {
      if (request.signal?.aborted) throw request.signal.reason as Error;
      if (timeout.aborted) {
        throw new Retryable(
          new EmbeddingError(
            `The embeddings endpoint ${endpoint} did not answer within ${Math.round(timeoutMs / 1000)} s.`,
            'timeout',
          ),
          null,
        );
      }
      // The cause can quote the request; only the endpoint is reported.
      throw new Retryable(
        new EmbeddingError(
          `Cannot reach the embeddings endpoint ${endpoint}.`,
          'network',
        ),
        null,
      );
    }

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      throw new EmbeddingError(
        `The embeddings endpoint ${endpoint} answered with a redirect (HTTP ${response.status}), ` +
          'which is not followed: set the base URL to the final address.',
        'http',
        response.status,
      );
    }

    let text: string;
    try {
      text = await readCapped(response, maxBytes);
    } catch (error) {
      if (error instanceof EmbeddingError) throw error;
      if (request.signal?.aborted) throw request.signal.reason as Error;
      throw new Retryable(
        new EmbeddingError(
          timeout.aborted
            ? `The embeddings endpoint ${endpoint} did not answer within ${Math.round(timeoutMs / 1000)} s.`
            : `The connection to the embeddings endpoint ${endpoint} broke.`,
          timeout.aborted ? 'timeout' : 'network',
        ),
        null,
      );
    }

    if (!response.ok) {
      const code = errorCode(
        text,
        Object.entries(request.headers ?? {})
          .filter(([name]) => name.toLowerCase() === 'authorization')
          .map(([, value]) => value),
      );
      const error = new EmbeddingError(
        `The embeddings endpoint ${endpoint} answered HTTP ${response.status}${code ? ` (${code})` : ''}.`,
        'http',
        response.status,
      );
      if (response.status === 429 || response.status >= 500) {
        throw new Retryable(
          error,
          retryAfterMs(response.headers.get('retry-after')),
        );
      }
      throw error;
    }

    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new EmbeddingError(
        `The embeddings endpoint ${endpoint} answered with something other than JSON.`,
        'bad-response',
        response.status,
      );
    }
  }
}
