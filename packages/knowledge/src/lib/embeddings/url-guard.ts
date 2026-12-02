import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { EmbeddingError, EmbeddingUrlDeniedError } from './errors.js';

/** `dns.lookup` takes no signal: stop waiting for it when the signal fires. */
function abortable<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason as Error);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error as Error);
      },
    );
  });
}

/**
 * SSRF policy for the embeddings base URL (spec §6). The URL is set by an instance admin, so the
 * URL itself counts as the explicit allowlist that opens loopback and private networks (Ollama or
 * vLLM on the same host or in the LAN). Never allowed, whoever sets it: cloud metadata endpoints,
 * link-local, unspecified, multicast and reserved addresses. Public hosts need https, because the
 * texts and the API key travel to them.
 *
 * Known limitation: the names are resolved here, before the request, and `fetch` resolves them
 * again. A DNS answer that changes in between (DNS rebinding) is not caught; pinning the address
 * needs a custom dispatcher (undici), which is a new dependency. The same holds when the operator
 * sets NODE_USE_ENV_PROXY=1: the proxy resolves the host itself.
 */

export type AddressClass = 'denied' | 'private' | 'public';

export type Lookup = (
  hostname: string,
) => Promise<{ address: string; family: number }[]>;

const defaultLookup: Lookup = (hostname) =>
  dnsLookup(hostname, { all: true, verbatim: true });

const DENIED = new BlockList();
// Link-local, where the cloud metadata services live (169.254.169.254, fe80::/10 …).
DENIED.addSubnet('169.254.0.0', 16, 'ipv4');
DENIED.addSubnet('fe80::', 10, 'ipv6');
// AWS metadata over IPv6, Alibaba Cloud metadata, Azure WireServer.
DENIED.addAddress('fd00:ec2::254', 'ipv6');
DENIED.addAddress('100.100.100.200', 'ipv4');
DENIED.addAddress('168.63.129.16', 'ipv4');
// "This network", unspecified, multicast, reserved and broadcast.
DENIED.addSubnet('0.0.0.0', 8, 'ipv4');
DENIED.addAddress('::', 'ipv6');
DENIED.addSubnet('224.0.0.0', 4, 'ipv4');
DENIED.addSubnet('240.0.0.0', 4, 'ipv4');
DENIED.addSubnet('ff00::', 8, 'ipv6');
// IETF protocol assignments (192.0.0.192 was Oracle Cloud's metadata), deprecated site-local,
// Teredo tunnels and local-use NAT64: the IPv4 behind them cannot be checked.
DENIED.addSubnet('192.0.0.0', 24, 'ipv4');
DENIED.addSubnet('fec0::', 10, 'ipv6');
DENIED.addSubnet('2001::', 32, 'ipv6');
DENIED.addSubnet('64:ff9b:1::', 48, 'ipv6');

const PRIVATE = new BlockList();
PRIVATE.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE.addSubnet('192.168.0.0', 16, 'ipv4');
// Carrier-grade NAT, also used by Tailscale and similar overlay networks.
PRIVATE.addSubnet('100.64.0.0', 10, 'ipv4');
// Unique local IPv6.
PRIVATE.addSubnet('fc00::', 7, 'ipv6');

/** The eight 16-bit groups of a valid IPv6 address (a trailing dotted IPv4 counts as two). */
function ipv6Groups(address: string): number[] {
  let text = address.toLowerCase();
  const dotted = /(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted?.[1]) {
    const [a = 0, b = 0, c = 0, d = 0] = dotted[1].split('.').map(Number);
    text = `${text.slice(0, -dotted[1].length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = '', tail] = text.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...Array<string>(zeros).fill('0'), ...right].map((g) =>
    parseInt(g, 16),
  );
}

const toIpv4 = (high: number, low: number) =>
  [high >> 8, high & 0xff, low >> 8, low & 0xff].join('.');

/**
 * The IPv4 address an IPv6 address carries, judged as that IPv4: mapped (::ffff:a.b.c.d), SIIT
 * (::ffff:0:a.b.c.d), IPv4-compatible (::a.b.c.d), NAT64 (64:ff9b::a.b.c.d) and 6to4
 * (2002:aabb:ccdd::). Teredo and local-use NAT64 are denied outright instead.
 */
function embeddedIpv4(
  address: string,
): { ipv4: string; translated: boolean } | null {
  const g = ipv6Groups(address);
  const zero = (from: number, to: number) =>
    g.slice(from, to).every((x) => x === 0);
  const [g0 = 0, g1 = 0, g2 = 0, , g4 = 0, g5 = 0, g6 = 0, g7 = 0] = g;
  const direct = (ipv4: string) => ({ ipv4, translated: false });
  // Through a relay or a NAT64 gateway: the path to the IPv4 is not local.
  const translated = (ipv4: string) => ({ ipv4, translated: true });
  if (zero(0, 5) && g5 === 0xffff) return direct(toIpv4(g6, g7));
  if (zero(0, 4) && g4 === 0xffff && g5 === 0) return direct(toIpv4(g6, g7));
  // ::/96 except :: and ::1 (judged as themselves).
  if (zero(0, 6) && (g6 !== 0 || g7 > 1)) return direct(toIpv4(g6, g7));
  if (g0 === 0x64 && g1 === 0xff9b && zero(2, 6)) {
    return translated(toIpv4(g6, g7));
  }
  if (g0 === 0x2002) return translated(toIpv4(g1, g2));
  return null;
}

export function classifyAddress(address: string): AddressClass {
  const family = isIP(address);
  if (family === 0) return 'denied';
  if (family === 6) {
    const v4 = embeddedIpv4(address);
    if (v4) {
      const inner = classifyAddress(v4.ipv4);
      // RFC 3056 and 6052 do not carry private IPv4; if they do, the key would cross a relay.
      return v4.translated && inner === 'private' ? 'public' : inner;
    }
  }
  const type = family === 4 ? 'ipv4' : 'ipv6';
  if (DENIED.check(address, type)) return 'denied';
  if (PRIVATE.check(address, type)) return 'private';
  return 'public';
}

/**
 * Checks the base URL and every address its host resolves to, right before a request. Returns the
 * parsed URL; throws `EmbeddingUrlDeniedError` with the reason. A name that does not resolve (or
 * not before `signal` fires) is a network error, which the caller may retry: in compose, a
 * restarting `ollama` container briefly has no DNS entry.
 */
export async function assertAllowedBaseUrl(
  baseUrl: string,
  lookup: Lookup = defaultLookup,
  signal?: AbortSignal,
): Promise<URL> {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new EmbeddingUrlDeniedError('The embeddings base URL is not a URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new EmbeddingUrlDeniedError(
      `The embeddings base URL must use http or https, not ${url.protocol.replace(':', '')}.`,
    );
  }
  if (url.username || url.password) {
    throw new EmbeddingUrlDeniedError(
      'The embeddings base URL must not carry credentials: put the API key in VECTORA_EMBEDDINGS_API_KEY.',
    );
  }
  const host = url.hostname.replace(/^\[(.*)\]$/, '$1');
  let addresses: string[];
  if (isIP(host)) {
    addresses = [host];
  } else {
    signal?.throwIfAborted();
    try {
      addresses = (await abortable(lookup(host), signal)).map((a) => a.address);
    } catch (error) {
      if (signal?.aborted) throw error;
      addresses = [];
    }
    if (addresses.length === 0) {
      throw new EmbeddingError(
        `Cannot resolve the embeddings host ${host}.`,
        'network',
      );
    }
  }
  const classes = addresses.map(classifyAddress);
  if (classes.includes('denied')) {
    throw new EmbeddingUrlDeniedError(
      `The embeddings host ${host} resolves to a link-local, cloud metadata or reserved address, ` +
        'which is never allowed.',
    );
  }
  if (classes.includes('public') && url.protocol !== 'https:') {
    throw new EmbeddingUrlDeniedError(
      `The embeddings host ${host} is on a public network: use https. Plain http is allowed only ` +
        'for loopback and private networks.',
    );
  }
  return url;
}
