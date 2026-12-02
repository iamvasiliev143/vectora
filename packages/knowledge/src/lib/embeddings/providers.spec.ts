import {
  FakeOpenAiServer,
  fakeVector,
} from '../../testing/fake-openai-server.js';
import {
  EmbeddingDimensionError,
  EmbeddingError,
  EmbeddingUrlDeniedError,
} from './errors.js';
import { createEmbeddingProvider } from './factory.js';
import { retryAfterMs, type HttpOptions } from './http.js';
import type { EmbeddingProvider } from './types.js';

const KEY = 'sk-test-SECRET-0123456789';
const SECRET_TEXT = 'confidential roadmap: acquire Initech';

function norm(v: Float32Array): number {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

describe('OpenAI-compatible provider (BYOK) against a fake server', () => {
  let server: FakeOpenAiServer;
  let baseUrl: string;
  let delays: number[];
  let http: HttpOptions;

  beforeEach(async () => {
    server = new FakeOpenAiServer({ dimension: 8, apiKey: KEY });
    baseUrl = await server.start();
    delays = [];
    http = {
      timeoutMs: 300,
      sleep: async (ms) => {
        delays.push(ms);
      },
      random: () => 0.5,
    };
  });

  afterEach(async () => {
    await server.stop();
  });

  async function provider(
    extra: Partial<{
      dimensions: number;
      batch: { maxItems: number; maxChars: number };
    }> = {},
  ): Promise<EmbeddingProvider> {
    const created = await createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl,
        model: 'text-embedding-3-small',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
        ...(extra.dimensions ? { dimensions: extra.dimensions } : {}),
      },
      {
        env: { VECTORA_EMBEDDINGS_API_KEY: KEY },
        http,
        batch: extra.batch,
      },
    );
    if (!created) throw new Error('expected a provider');
    server.requests.length = 0;
    return created;
  }

  it('probes the dimension, sends the key as Bearer only, returns unit vectors in order', async () => {
    const p = await provider();
    expect(p.dimension).toBe(8);
    expect(p.id).toBe('openai-compatible/text-embedding-3-small/8');
    server.shuffle = true;
    const vectors = await p.embed(['alpha', 'beta', 'gamma'], 'document');
    expect(vectors).toHaveLength(3);
    for (const v of vectors) expect(norm(v)).toBeCloseTo(1, 5);
    // Same direction as the fake's raw vector for that text, despite the shuffled response.
    const raw = fakeVector('beta', 8);
    const rawNorm = Math.sqrt(raw.reduce((s, x) => s + x * x, 0));
    expect(vectors[1]?.[0]).toBeCloseTo((raw[0] ?? 0) / rawNorm, 5);

    const [request] = server.requests;
    expect(request?.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(request?.body).toEqual({
      model: 'text-embedding-3-small',
      input: ['alpha', 'beta', 'gamma'],
      encoding_format: 'float',
    });
    expect(request?.path).toBe('/v1/embeddings');
  });

  it('passes "dimensions" and checks the answer against it', async () => {
    const p = await provider({ dimensions: 4 });
    expect(p.dimension).toBe(4);
    await p.embed(['x'], 'query');
    expect(server.requests[0]?.body.dimensions).toBe(4);
  });

  it('splits into batches of at most 64 texts and the character limit, keeping order', async () => {
    const p = await provider({ batch: { maxItems: 64, maxChars: 1_000 } });
    const texts = Array.from({ length: 150 }, (_, i) => `text ${i}`);
    const vectors = await p.embed(texts, 'document');
    expect(server.requests.map((r) => r.body.input?.length)).toEqual([
      64, 64, 22,
    ]);
    expect(vectors).toHaveLength(150);

    server.requests.length = 0;
    await p.embed(
      ['a'.repeat(600), 'b'.repeat(600), 'c'.repeat(100)],
      'document',
    );
    expect(server.requests.map((r) => r.body.input?.length)).toEqual([1, 2]);
  });

  it('retries 429 and 5xx with backoff and Retry-After, then succeeds', async () => {
    const p = await provider();
    server.fail(
      { status: 429, retryAfter: '2' },
      { status: 503 },
      { status: 500 },
    );
    const vectors = await p.embed(['x'], 'document');
    expect(vectors).toHaveLength(1);
    expect(server.requests).toHaveLength(4);
    // Retry-After: 2 s; then exponential 500·2^1 and 500·2^2 with jitter at 0.5 → 75 %.
    expect(delays).toEqual([2_000, 750, 1_500]);
  });

  it('gives up after 3 retries with the last status', async () => {
    const p = await provider();
    server.fail(
      { status: 500 },
      { status: 502 },
      { status: 503 },
      { status: 504 },
    );
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingError);
    expect((error as EmbeddingError).status).toBe(504);
    expect(server.requests).toHaveLength(4);
  });

  it.each([400, 401, 403, 404, 413, 422])(
    'does not retry HTTP %i',
    async (status) => {
      const p = await provider();
      server.fail({ status });
      const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
      expect((error as EmbeddingError).status).toBe(status);
      expect(server.requests).toHaveLength(1);
      expect(delays).toEqual([]);
    },
  );

  it('retries a request that hangs past the timeout, and a reset connection', async () => {
    const p = await provider();
    server.fail('hang', 'reset');
    const started = Date.now();
    await expect(p.embed(['x'], 'document')).resolves.toHaveLength(1);
    expect(server.requests).toHaveLength(3);
    expect(Date.now() - started).toBeGreaterThanOrEqual(250);
  });

  it('reports a timeout after the last retry', async () => {
    const p = await provider();
    server.fail('hang', 'hang', 'hang', 'hang');
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect((error as EmbeddingError).code).toBe('timeout');
    expect((error as Error).message).toMatch(/did not answer within 0 s/);
  });

  it('stops at once when the caller aborts, without retrying', async () => {
    // A long per-attempt timeout: the abort, not the timeout, must end the request.
    http = { ...http, timeoutMs: 10_000 };
    const p = await provider();
    server.fail('hang');
    const controller = new AbortController();
    const pending = p.embed(['x'], 'document', controller.signal);
    setTimeout(() => controller.abort(new Error('shutdown')), 50);
    await expect(pending).rejects.toThrow('shutdown');
    expect(server.requests).toHaveLength(1);
  });

  it('stops during the backoff pause when the caller aborts (real sleep)', async () => {
    // The real abortable sleep: no injected one.
    http = { ...http, sleep: undefined, backoffMs: 10_000 };
    const p = await provider();
    server.fail({ status: 503 });
    const controller = new AbortController();
    const started = Date.now();
    const pending = p.embed(['x'], 'document', controller.signal);
    setTimeout(() => controller.abort(new Error('shutdown')), 100);
    await expect(pending).rejects.toThrow('shutdown');
    expect(Date.now() - started).toBeLessThan(3_000);
    expect(server.requests).toHaveLength(1);
  });

  it('follows an HTTP-date Retry-After, and gives up at once on one longer than 60 s', async () => {
    const p = await provider();
    server.fail({
      status: 429,
      retryAfter: new Date(Date.now() + 3_000).toUTCString(),
    });
    await expect(p.embed(['x'], 'document')).resolves.toHaveLength(1);
    expect(delays[0]).toBeGreaterThan(1_000);
    expect(delays[0]).toBeLessThanOrEqual(3_000);

    server.requests.length = 0;
    server.fail({ status: 429, retryAfter: '3600' });
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect((error as EmbeddingError).status).toBe(429);
    expect((error as Error).message).toMatch(/retry after 3600 s.*not retried/);
    expect(server.requests).toHaveLength(1);
  });

  it.each(['missing', 'duplicate', 'out-of-range'] as const)(
    'refuses a response with a %s "index"',
    async (badIndex) => {
      const p = await provider();
      server.fail({ badIndex });
      await expect(p.embed(['a', 'b'], 'document')).rejects.toThrow(
        /missing, repeated or out-of-range "index"/,
      );
      expect(server.requests).toHaveLength(1);
    },
  );

  it('reports a non-vector item as a bad response, not as a model change', async () => {
    const p = await provider();
    server.fail('null-embedding');
    const error = await p
      .embed(['a', 'b'], 'document')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingError);
    expect(error).not.toBeInstanceOf(EmbeddingDimensionError);
    expect((error as EmbeddingError).code).toBe('bad-response');
  });

  it('refuses a 200 response that is not JSON (a captive proxy page)', async () => {
    const p = await provider();
    server.fail('not-json');
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect((error as EmbeddingError).code).toBe('bad-response');
    expect((error as Error).message).not.toContain('proxy login');
  });

  it('checks the address again before every retry (SSRF)', async () => {
    const port = new URL(baseUrl).port;
    const answers = ['127.0.0.1', '169.254.169.254'];
    http = {
      ...http,
      lookup: async () => [
        { address: answers.shift() ?? '169.254.169.254', family: 4 },
      ],
    };
    server.fail({ status: 503 });
    const error = await createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl: `http://localhost:${port}/v1`,
        model: 'm',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
      },
      { env: { VECTORA_EMBEDDINGS_API_KEY: KEY }, http },
    ).catch((e: unknown) => e);
    // The first attempt passed the check and got 503; before the retry the name "moved" to the
    // metadata address, and the retry is refused without a second request.
    expect(error).toBeInstanceOf(EmbeddingUrlDeniedError);
    expect(server.requests).toHaveLength(1);
  });

  it('retries when the host does not resolve for a moment (restarting container)', async () => {
    const port = new URL(baseUrl).port;
    let calls = 0;
    http = {
      ...http,
      lookup: async () => {
        calls++;
        if (calls === 1) throw new Error('EAI_AGAIN');
        return [{ address: '127.0.0.1', family: 4 }];
      },
    };
    const p = await createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl: `http://localhost:${port}/v1`,
        model: 'm',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
      },
      { env: { VECTORA_EMBEDDINGS_API_KEY: KEY }, http },
    );
    expect(p?.dimension).toBe(8);
    expect(calls).toBe(2);
    expect(delays).toHaveLength(1);
  });

  it('does not follow redirects', async () => {
    const p = await provider();
    server.fail({ redirect: 'http://169.254.169.254/latest/meta-data/' });
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect((error as Error).message).toMatch(
      /redirect \(HTTP 307\), which is not followed/,
    );
    expect(server.requests).toHaveLength(1);
  });

  it('fails without retry when the model answers with another dimension', async () => {
    const p = await provider();
    server.fail({ wrongDimension: 12 });
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingDimensionError);
    expect((error as Error).message).toMatch(/12 dimensions.*has 8/);
    expect(server.requests).toHaveLength(1);
  });

  it('keeps the key, headers and the texts out of every error, even when the server echoes them', async () => {
    const created = createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl,
        model: 'text-embedding-3-small',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
      },
      { env: { VECTORA_EMBEDDINGS_API_KEY: 'sk-wrong-SECRET-key' }, http },
    );
    const error = await created.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingError);
    const message = `${(error as Error).message} ${String((error as Error).stack)}`;
    expect(message).toContain('HTTP 401 (invalid_api_key)');
    expect(message).not.toContain('sk-wrong');
    expect(message).not.toContain('Bearer');
    expect(message).not.toContain('dimension probe');

    const p = await provider();
    server.fail({
      status: 400,
      body: JSON.stringify({
        error: { message: `bad input ${SECRET_TEXT} ${KEY}` },
      }),
    });
    const second = await p
      .embed([SECRET_TEXT], 'document')
      .catch((e: unknown) => e);
    const text = `${(second as Error).message} ${String((second as Error).stack)}`;
    expect(text).not.toContain('Initech');
    expect(text).not.toContain(KEY);
  });

  it('drops a provider error code that is the key echoed back', async () => {
    const p = await provider();
    server.fail({
      status: 400,
      body: JSON.stringify({ error: { code: KEY, type: KEY } }),
    });
    const error = await p.embed(['x'], 'document').catch((e: unknown) => e);
    expect((error as Error).message).toMatch(/answered HTTP 400\.$/);
    expect((error as Error).message).not.toContain('SECRET');
  });

  it('keeps a key in the base URL query out of messages', async () => {
    const created = await createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl: `${baseUrl}?api-key=${KEY}`,
        model: 'm',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
      },
      { env: { VECTORA_EMBEDDINGS_API_KEY: KEY }, http },
    );
    server.fail({ status: 418 });
    const error = await created
      ?.embed(['x'], 'document')
      .catch((e: unknown) => e);
    expect((error as Error).message).toMatch(/HTTP 418/);
    expect((error as Error).message).not.toContain(KEY);
  });

  it('refuses a response larger than the limit', async () => {
    const p = await createEmbeddingProvider(
      {
        provider: 'openai-compatible',
        baseUrl,
        model: 'm',
        apiKeyRef: 'VECTORA_EMBEDDINGS_API_KEY',
      },
      {
        env: { VECTORA_EMBEDDINGS_API_KEY: KEY },
        http: { ...http, maxResponseBytes: 2_000 },
      },
    );
    const many = Array.from({ length: 40 }, (_, i) => `t${i}`);
    await expect(p?.embed(many, 'document')).rejects.toThrow(
      /larger than 2000 bytes/,
    );
  });

  it('checks the URL against the SSRF policy before the first request', async () => {
    const error = await createEmbeddingProvider({
      provider: 'openai-compatible',
      baseUrl: 'http://169.254.169.254/v1',
      model: 'm',
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingUrlDeniedError);
    expect(server.requests).toHaveLength(0);
  });
});

describe('createEmbeddingProvider', () => {
  it('returns null when embeddings are off: search runs on FTS only', async () => {
    await expect(
      createEmbeddingProvider({ provider: 'off' }),
    ).resolves.toBeNull();
  });

  it.each(['', ' model', 'model\nX: 1', 'a'.repeat(201)])(
    'refuses the model name %j',
    async (model) => {
      await expect(
        createEmbeddingProvider({
          provider: 'ollama',
          baseUrl: 'http://127.0.0.1:11434',
          model,
        }),
      ).rejects.toThrow(/model name/);
    },
  );

  it('refuses more than 4000 dimensions with a hint', async () => {
    await expect(
      createEmbeddingProvider({
        provider: 'openai-compatible',
        baseUrl: 'http://127.0.0.1:1/v1',
        model: 'm',
        dimensions: 4096,
      }),
    ).rejects.toThrow(/at most 4000 can be indexed.*Set "dimensions"/);
  });

  it('refuses a model that now returns another dimension than the embedding set', async () => {
    const server = new FakeOpenAiServer({ dimension: 8 });
    const baseUrl = await server.start();
    try {
      await expect(
        createEmbeddingProvider(
          { provider: 'openai-compatible', baseUrl, model: 'm' },
          { expectDimension: 16 },
        ),
      ).rejects.toThrow(EmbeddingDimensionError);
    } finally {
      await server.stop();
    }
  });

  it('adds the model prefixes for documents and queries (nomic)', async () => {
    const server = new FakeOpenAiServer({ dimension: 8 });
    const baseUrl = await server.start();
    try {
      const p = await createEmbeddingProvider({
        provider: 'openai-compatible',
        baseUrl,
        model: 'nomic-embed-text:v1.5',
      });
      await p?.embed(['how do upgrades work'], 'query');
      await p?.embed(['Upgrades run migrations.'], 'document');
      expect(server.requests.map((r) => r.body.input?.[0])).toEqual([
        'search_document: dimension probe',
        'search_query: how do upgrades work',
        'search_document: Upgrades run migrations.',
      ]);
    } finally {
      await server.stop();
    }
  });
});

describe('Ollama provider', () => {
  it('posts to /api/embed with truncate and returns unit vectors', async () => {
    const server = new FakeOpenAiServer({ dimension: 6 });
    const root = (await server.start()).replace(/\/v1$/, '');
    try {
      const p = await createEmbeddingProvider({
        provider: 'ollama',
        baseUrl: root,
        model: 'all-minilm',
      });
      expect(p?.id).toBe('ollama/all-minilm/6');
      const vectors = await p?.embed(['a', 'b'], 'query');
      expect(vectors?.map(norm).map((n) => n.toFixed(5))).toEqual([
        '1.00000',
        '1.00000',
      ]);
      expect(server.requests.at(-1)).toMatchObject({
        path: '/api/embed',
        body: { model: 'all-minilm', input: ['a', 'b'], truncate: true },
      });
      expect(server.requests.at(-1)?.headers.authorization).toBeUndefined();
      server.fail({ wrongDimension: 3 });
      await expect(p?.embed(['c'], 'document')).rejects.toThrow(
        EmbeddingDimensionError,
      );
    } finally {
      await server.stop();
    }
  });
});

describe('retryAfterMs', () => {
  it('reads seconds and HTTP dates', () => {
    expect(retryAfterMs('3')).toBe(3_000);
    const now = Date.parse('2026-12-02T10:00:00Z');
    expect(retryAfterMs('Wed, 02 Dec 2026 10:00:05 GMT', now)).toBe(5_000);
    expect(retryAfterMs('soon')).toBeNull();
    expect(retryAfterMs(null)).toBeNull();
  });

  it('reads fractional seconds and refuses what only looks like a date to Date.parse', () => {
    expect(retryAfterMs('1.5')).toBe(1_500);
    // Date.parse('1.5') is a date in 2001: it must not become a 0 ms pause.
    expect(retryAfterMs('1.5x')).toBeNull();
    expect(retryAfterMs('2026')).toBe(2_026_000);
    expect(retryAfterMs('12/02/2026')).toBeNull();
  });
});
