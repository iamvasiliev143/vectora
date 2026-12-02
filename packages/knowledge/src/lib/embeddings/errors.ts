/**
 * Every message is written by this package: no request headers, no request body (the texts being
 * embedded) and no API key ever reach it, and the response body only as a short, filtered code.
 */
export class EmbeddingError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'config'
      | 'url-denied'
      | 'http'
      | 'network'
      | 'timeout'
      | 'bad-response'
      | 'dimension',
    /** HTTP status, when there was a response. */
    readonly status?: number,
  ) {
    super(message);
    this.name = 'EmbeddingError';
  }
}

/** The endpoint answered with vectors of another size than the embedding set expects. */
export class EmbeddingDimensionError extends EmbeddingError {
  constructor(message: string) {
    super(message, 'dimension');
    this.name = 'EmbeddingDimensionError';
  }
}

/** The base URL points somewhere the server must not call (cloud metadata, link-local, …). */
export class EmbeddingUrlDeniedError extends EmbeddingError {
  constructor(message: string) {
    super(message, 'url-denied');
    this.name = 'EmbeddingUrlDeniedError';
  }
}
