import { createHash } from 'node:crypto';
import {
  createServer,
  type IncomingHttpHeaders,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';

/** What the next request gets instead of vectors. */
export type FakeFault =
  | { status: number; retryAfter?: string; body?: string }
  | 'hang'
  | 'reset'
  | { redirect: string }
  | { wrongDimension: number }
  | { badIndex: 'missing' | 'duplicate' | 'out-of-range' }
  | 'null-embedding'
  | 'not-json';

export interface FakeRequest {
  path: string;
  headers: IncomingHttpHeaders;
  body: { model?: string; input?: string[]; dimensions?: number } & Record<
    string,
    unknown
  >;
}

/** Deterministic pseudo-embedding: the same text always gets the same vector. */
export function fakeVector(text: string, dimension: number): number[] {
  const out: number[] = [];
  let block = 0;
  while (out.length < dimension) {
    const digest = createHash('sha256').update(`${block++}:${text}`).digest();
    for (let i = 0; i + 1 < digest.length && out.length < dimension; i += 2) {
      out.push((digest.readUInt16BE(i) - 32768) / 32768);
    }
  }
  return out;
}

/**
 * A local OpenAI-compatible embeddings server (`POST /v1/embeddings`) for BYOK tests: no network,
 * deterministic vectors, scripted faults, and a log of what reached it.
 */
export class FakeOpenAiServer {
  readonly requests: FakeRequest[] = [];
  private readonly faults: FakeFault[] = [];
  private readonly server: Server;
  private readonly hanging = new Set<ServerResponse>();
  /** Returns `data` in reverse order, to prove the client sorts by `index`. */
  shuffle = false;

  constructor(
    private readonly options: { dimension: number; apiKey?: string } = {
      dimension: 8,
    },
  ) {
    this.server = createServer((req, res) => {
      let raw = '';
      req.setEncoding('utf8');
      req.on('data', (chunk: string) => (raw += chunk));
      req.on('end', () =>
        this.handle(
          new URL(req.url ?? '/', 'http://fake').pathname,
          req.headers,
          raw,
          res,
        ),
      );
    });
  }

  async start(): Promise<string> {
    await new Promise<void>((resolve) =>
      this.server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = this.server.address() as AddressInfo;
    return `http://127.0.0.1:${port}/v1`;
  }

  async stop(): Promise<void> {
    for (const res of this.hanging) res.destroy();
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server.close(() => resolve()));
  }

  /** Queues faults for the next requests, in order. */
  fail(...faults: FakeFault[]): void {
    this.faults.push(...faults);
  }

  private handle(
    url: string,
    headers: IncomingHttpHeaders,
    raw: string,
    res: ServerResponse,
  ): void {
    let body: FakeRequest['body'] = {};
    try {
      body = JSON.parse(raw) as FakeRequest['body'];
    } catch {
      // Recorded as empty.
    }
    this.requests.push({ path: url, headers, body });

    const fault = this.faults.shift();
    if (fault === 'hang') {
      this.hanging.add(res);
      return;
    }
    if (fault === 'not-json') {
      res
        .writeHead(200, { 'content-type': 'text/html' })
        .end('<html>proxy login</html>');
      return;
    }
    if (fault === 'reset') {
      res.socket?.destroy();
      return;
    }
    if (typeof fault === 'object' && 'redirect' in fault) {
      res.writeHead(307, { location: fault.redirect }).end();
      return;
    }
    if (typeof fault === 'object' && 'status' in fault) {
      res
        .writeHead(fault.status, {
          'content-type': 'application/json',
          ...(fault.retryAfter ? { 'retry-after': fault.retryAfter } : {}),
        })
        .end(fault.body ?? JSON.stringify({ error: { type: 'fake_error' } }));
      return;
    }

    if (url === '/api/embed') {
      // Ollama's native shape, for the Ollama adapter's tests.
      const input = body.input ?? [];
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify({
          model: body.model,
          embeddings: input.map((text) =>
            fakeVector(
              text,
              typeof fault === 'object' && 'wrongDimension' in fault
                ? fault.wrongDimension
                : this.options.dimension,
            ),
          ),
        }),
      );
      return;
    }
    if (url !== '/v1/embeddings') {
      res.writeHead(404).end();
      return;
    }
    if (
      this.options.apiKey &&
      headers.authorization !== `Bearer ${this.options.apiKey}`
    ) {
      res.writeHead(401, { 'content-type': 'application/json' }).end(
        // Echoes the request like some gateways do: the client must not repeat it.
        JSON.stringify({
          error: {
            code: 'invalid_api_key',
            message: `Incorrect API key provided: ${headers.authorization ?? ''}; input: ${raw}`,
          },
        }),
      );
      return;
    }
    const dimension =
      typeof fault === 'object' && 'wrongDimension' in fault
        ? fault.wrongDimension
        : (body.dimensions ?? this.options.dimension);
    const input = body.input ?? [];
    const data = input.map((text, index) => ({
      object: 'embedding',
      index,
      embedding: fakeVector(text, dimension),
    }));
    if (this.shuffle) data.reverse();
    if (fault === 'null-embedding' && data[0]) {
      (data[0] as { embedding: unknown }).embedding = null;
    }
    if (fault && typeof fault === 'object' && 'badIndex' in fault && data[0]) {
      const first = data[0] as { index?: number };
      if (fault.badIndex === 'missing') delete first.index;
      if (fault.badIndex === 'duplicate' && data[1])
        first.index = data[1].index;
      if (fault.badIndex === 'out-of-range') first.index = 99;
    }
    res
      .writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify({ object: 'list', data, model: body.model }));
  }
}
