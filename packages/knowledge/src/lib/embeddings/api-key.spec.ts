import { resolveApiKey } from './api-key.js';
import { EmbeddingError } from './errors.js';

const KEY = 'sk-test-0123456789';

describe('resolveApiKey', () => {
  it('reads the key from the environment variable', async () => {
    await expect(
      resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', {
        env: { VECTORA_EMBEDDINGS_API_KEY: ` ${KEY}\n` },
      }),
    ).resolves.toBe(KEY);
  });

  it('reads the key from the file named by <ref>_FILE (Docker secrets)', async () => {
    const read = vi.fn(async () => `${KEY}\n`);
    await expect(
      resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', {
        env: { VECTORA_EMBEDDINGS_API_KEY_FILE: '/run/secrets/emb' },
        readFile: read,
      }),
    ).resolves.toBe(KEY);
    expect(read).toHaveBeenCalledWith('/run/secrets/emb');
  });

  it.each([
    'DATABASE_URL',
    'VECTORA_SECRET',
    'PATH',
    'vectora_embeddings_x',
    'VECTORA_EMBEDDINGS_API_KEY_FILE',
  ])(
    'refuses to read %s: only VECTORA_EMBEDDINGS_* can be named',
    async (ref) => {
      const error = await resolveApiKey(ref, {
        env: { [ref]: 'postgres://u:dbpass@db/x' },
      }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(EmbeddingError);
      expect((error as Error).message).not.toContain('dbpass');
    },
  );

  it('says where to put a missing key, without any value', async () => {
    await expect(
      resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', { env: {} }),
    ).rejects.toThrow(/VECTORA_EMBEDDINGS_API_KEY_FILE/);
  });

  it('refuses both the variable and the file at once', async () => {
    await expect(
      resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', {
        env: {
          VECTORA_EMBEDDINGS_API_KEY: KEY,
          VECTORA_EMBEDDINGS_API_KEY_FILE: '/run/secrets/emb',
        },
      }),
    ).rejects.toThrow(/not both/);
  });

  it('does not quote the file contents or the error of a failed read', async () => {
    const error = await resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', {
      env: { VECTORA_EMBEDDINGS_API_KEY_FILE: '/run/secrets/emb' },
      readFile: async () => {
        throw new Error(`EACCES ${KEY}`);
      },
    }).catch((e: unknown) => e);
    expect((error as Error).message).toMatch(/Cannot read the API key file/);
    expect((error as Error).message).not.toContain(KEY);
  });

  it.each([
    ['line breaks (header injection)', `${KEY}\r\nX-Evil: 1`],
    ['a tab', `sk-a\tb`],
    ['a NUL', 'sk-a\u0000b'],
    ['non-ASCII', 'sk-ключ'],
    ['a space inside', 'sk-a b'],
  ])('refuses a key with %s', async (_, value) => {
    const error = await resolveApiKey('VECTORA_EMBEDDINGS_API_KEY', {
      env: { VECTORA_EMBEDDINGS_API_KEY: value },
    }).catch((e: unknown) => e);
    expect((error as Error).message).toMatch(/printable ASCII/);
    expect((error as Error).message).not.toContain('sk-');
  });

  it('never quotes an apiKeyRef that looks like a pasted key', async () => {
    const error = await resolveApiKey('sk-proj-REALSECRETVALUE1234567890', {
      env: {},
    }).catch((e: unknown) => e);
    expect((error as Error).message).toMatch(/not hold the key itself/);
    expect((error as Error).message).not.toContain('REALSECRET');
    // Not even a name-shaped value: an all-caps key would look like one.
    const named = await resolveApiKey('SKLIVEABCDEF0123456789', {
      env: {},
    }).catch((e: unknown) => e);
    expect((named as Error).message).not.toContain('SKLIVE');
  });
});
