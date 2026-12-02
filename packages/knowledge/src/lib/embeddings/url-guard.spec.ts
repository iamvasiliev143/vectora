import { EmbeddingUrlDeniedError } from './errors.js';
import {
  assertAllowedBaseUrl,
  classifyAddress,
  type Lookup,
} from './url-guard.js';

const resolvesTo =
  (...addresses: string[]): Lookup =>
  async () =>
    addresses.map((address) => ({
      address,
      family: address.includes(':') ? 6 : 4,
    }));

describe('classifyAddress', () => {
  it.each([
    // Cloud metadata and link-local: never.
    ['169.254.169.254', 'denied'],
    ['169.254.0.1', 'denied'],
    ['fe80::1', 'denied'],
    ['fd00:ec2::254', 'denied'],
    ['100.100.100.200', 'denied'],
    ['168.63.129.16', 'denied'],
    // IPv4 smuggled in IPv6.
    ['::ffff:169.254.169.254', 'denied'],
    ['::ffff:a9fe:a9fe', 'denied'],
    ['64:ff9b::169.254.169.254', 'denied'],
    ['::ffff:127.0.0.1', 'private'],
    // Unspecified, multicast, reserved, broadcast.
    ['0.0.0.0', 'denied'],
    ['::', 'denied'],
    ['224.0.0.1', 'denied'],
    ['ff02::1', 'denied'],
    ['255.255.255.255', 'denied'],
    ['240.0.0.1', 'denied'],
    // Loopback and private: allowed (the admin's URL is the allowlist).
    ['127.0.0.1', 'private'],
    ['127.1.2.3', 'private'],
    ['::1', 'private'],
    ['10.0.0.5', 'private'],
    ['172.16.0.1', 'private'],
    ['172.31.255.255', 'private'],
    ['192.168.1.20', 'private'],
    ['100.64.0.1', 'private'],
    ['fd12:3456::1', 'private'],
    // Public.
    ['172.32.0.1', 'public'],
    ['8.8.8.8', 'public'],
    ['2001:4860:4860::8888', 'public'],
    // Not an address.
    ['not-an-ip', 'denied'],
  ])('%s → %s', (address, expected) => {
    expect(classifyAddress(address)).toBe(expected);
  });
});

describe('assertAllowedBaseUrl', () => {
  it.each([
    'http://127.0.0.1:11434',
    'http://[::1]:11434',
    'http://192.168.1.10:8000/v1',
    'http://10.1.2.3/v1',
    'https://api.example.com/v1',
  ])('allows %s', async (url) => {
    await expect(
      assertAllowedBaseUrl(url, resolvesTo('203.0.113.10')),
    ).resolves.toBeInstanceOf(URL);
  });

  it('allows http to a name that resolves to a private address (ollama in compose)', async () => {
    await expect(
      assertAllowedBaseUrl('http://ollama:11434', resolvesTo('172.18.0.3')),
    ).resolves.toBeInstanceOf(URL);
  });

  it.each([
    ['http://169.254.169.254/latest', /never allowed/],
    ['http://[fd00:ec2::254]/', /never allowed/],
    // The WHATWG parser normalizes decimal, octal and hex IPv4 forms.
    ['http://2852039166/', /never allowed/],
    ['http://0251.0376.0251.0376/', /never allowed/],
    ['http://0xa9fea9fe/', /never allowed/],
    ['http://[::ffff:169.254.169.254]/', /never allowed/],
    ['http://0.0.0.0:11434', /never allowed/],
    ['http://8.8.8.8/v1', /use https/],
    ['ftp://127.0.0.1/', /http or https/],
    ['file:///etc/passwd', /http or https/],
    ['gopher://127.0.0.1:6379/', /http or https/],
    ['http://user:secret@127.0.0.1/', /must not carry credentials/],
    ['not a url', /not a URL/],
  ])('denies %s', async (url, message) => {
    const error = await assertAllowedBaseUrl(url, resolvesTo('8.8.8.8')).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(EmbeddingUrlDeniedError);
    expect((error as Error).message).toMatch(message);
    expect((error as Error).message).not.toContain('secret');
  });

  it('denies a name that resolves to metadata, even over https', async () => {
    await expect(
      assertAllowedBaseUrl(
        'https://metadata.example.internal',
        resolvesTo('169.254.169.254'),
      ),
    ).rejects.toThrow(/never allowed/);
  });

  it('denies a name when any of its addresses is denied', async () => {
    await expect(
      assertAllowedBaseUrl(
        'https://mixed.example.com',
        resolvesTo('203.0.113.10', 'fe80::1'),
      ),
    ).rejects.toThrow(/never allowed/);
  });

  it('requires https when any address of a name is public', async () => {
    await expect(
      assertAllowedBaseUrl(
        'http://split.example.com',
        resolvesTo('10.0.0.1', '203.0.113.10'),
      ),
    ).rejects.toThrow(/use https/);
  });

  it('denies a name that does not resolve', async () => {
    const failing: Lookup = async () => {
      throw new Error('ENOTFOUND');
    };
    await expect(
      assertAllowedBaseUrl('http://nowhere.invalid', failing),
    ).rejects.toThrow(/Cannot resolve/);
  });

  it('resolves localhost with the real resolver to loopback', async () => {
    await expect(
      assertAllowedBaseUrl('http://localhost:11434'),
    ).resolves.toBeInstanceOf(URL);
  });
});
