import { EmbeddingError, EmbeddingUrlDeniedError } from './errors.js';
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
    // IPv4-compatible, SIIT, 6to4: decoded and judged as the IPv4 inside.
    ['::a9fe:a9fe', 'denied'],
    ['::169.254.169.254', 'denied'],
    ['::7f00:1', 'private'],
    ['::ffff:0:a9fe:a9fe', 'denied'],
    ['2002:a9fe:a9fe::', 'denied'],
    ['2002:a9fe:a9fe:1::5', 'denied'],
    ['2002:0808:0808::1', 'public'],
    // A private IPv4 behind 6to4 or NAT64 crosses a relay: https only.
    ['2002:0a00:0001::1', 'public'],
    ['64:ff9b::10.0.0.1', 'public'],
    // Teredo and local-use NAT64: the IPv4 behind them is not checkable.
    ['2001:0:4136:e378::1', 'denied'],
    ['64:ff9b:1::a9fe:a9fe', 'denied'],
    // Deprecated site-local; IETF protocol assignments (old Oracle Cloud metadata).
    ['fec0::1', 'denied'],
    ['192.0.0.192', 'denied'],
    // 2001:db8::/32 is documentation, not Teredo (2001::/32): public, so https only.
    ['2001:db8::1', 'public'],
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
    ['https://[::169.254.169.254]/', /never allowed/],
    ['https://[2002:a9fe:a9fe::]/', /never allowed/],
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

  it('reports a name that does not resolve as a network error (retryable), not as denied', async () => {
    const failing: Lookup = async () => {
      throw new Error('ENOTFOUND');
    };
    const error = await assertAllowedBaseUrl(
      'http://nowhere.invalid',
      failing,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmbeddingError);
    expect(error).not.toBeInstanceOf(EmbeddingUrlDeniedError);
    expect((error as EmbeddingError).code).toBe('network');
    expect((error as Error).message).toMatch(/Cannot resolve/);
  });

  it('stops waiting for a hanging lookup when the signal fires', async () => {
    const hanging: Lookup = () => new Promise(() => undefined);
    const started = Date.now();
    await expect(
      assertAllowedBaseUrl(
        'http://slow.example',
        hanging,
        AbortSignal.timeout(100),
      ),
    ).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(2_000);
  });

  it('resolves localhost with the real resolver to loopback', async () => {
    await expect(
      assertAllowedBaseUrl('http://localhost:11434'),
    ).resolves.toBeInstanceOf(URL);
  });
});
