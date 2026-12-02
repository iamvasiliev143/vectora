import { readFile } from 'node:fs/promises';
import { EmbeddingError } from './errors.js';

export const DEFAULT_API_KEY_REF = 'VECTORA_EMBEDDINGS_API_KEY';

/**
 * Only variables of this family can be named: otherwise `apiKeyRef: 'DATABASE_URL'` would send
 * any server secret as a Bearer token to the configured URL.
 */
const KEY_REF = /^VECTORA_EMBEDDINGS_[A-Z0-9_]*$/;

export interface ApiKeySource {
  env?: NodeJS.ProcessEnv;
  readFile?: (path: string) => Promise<string>;
}

/**
 * Reads the BYOK key from `<ref>` or from the file named by `<ref>_FILE` (Docker secrets). The key
 * never appears in config, argv, logs or error messages.
 */
export async function resolveApiKey(
  ref: string,
  source: ApiKeySource = {},
): Promise<string> {
  if (!KEY_REF.test(ref) || ref.endsWith('_FILE')) {
    // Quote the value only if it looks like a variable name: an admin may have pasted the key.
    const shown = /^[A-Z][A-Z0-9_]{0,63}$/.test(ref) ? ` (got ${ref})` : '';
    throw new EmbeddingError(
      `apiKeyRef must name an environment variable starting with VECTORA_EMBEDDINGS_${shown}, ` +
        'not hold the key itself.',
      'config',
    );
  }
  const env = source.env ?? process.env;
  const direct = env[ref];
  const file = env[`${ref}_FILE`];
  if (direct && file) {
    throw new EmbeddingError(
      `Set either ${ref} or ${ref}_FILE, not both.`,
      'config',
    );
  }
  let key = direct;
  if (!key && file) {
    try {
      key = await (source.readFile ?? ((p) => readFile(p, 'utf8')))(file);
    } catch {
      throw new EmbeddingError(
        `Cannot read the API key file named by ${ref}_FILE.`,
        'config',
      );
    }
  }
  key = key?.trim();
  if (!key) {
    throw new EmbeddingError(
      `The embeddings API key is not set: put it in ${ref} or in a file named by ${ref}_FILE.`,
      'config',
    );
  }
  // A header value: visible ASCII only. CR/LF would inject headers; tabs, NUL or non-ASCII make
  // fetch fail locally in a way that looks like a network error.
  if (!/^[\x21-\x7e]+$/.test(key)) {
    throw new EmbeddingError(
      `The embeddings API key in ${ref} has spaces, line breaks or characters outside printable ASCII.`,
      'config',
    );
  }
  return key;
}
