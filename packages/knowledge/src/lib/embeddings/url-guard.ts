import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { EmbeddingUrlDeniedError } from './errors.js';

/**
 * SSRF policy for the embeddings base URL (spec §6). The URL is set by an instance admin, so the
 * URL itself counts as the explicit allowlist that opens loopback and private networks (Ollama or
 * vLLM on the same host or in the LAN). Never allowed, whoever sets it: cloud metadata endpoints,
 * link-local, unspecified, multicast and reserved addresses. Public hosts need https, because the
 * texts and the API key travel to them.
 *
 * Known limitation: the names are resolved here, before the request, and `fetch` resolves them
 * again. A DNS answer that changes in between (DNS rebinding) is not caught; pinning the address
 * needs a custom dispatcher (undici), which is a new dependency.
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

/** IPv4 carried inside IPv6 (::ffff:a.b.c.d, NAT64 64:ff9b::a.b.c.d) is judged as that IPv4. */
function embeddedIpv4(address: string): string | null {
  const lower = address.toLowerCase();
  const match = /^(?:::ffff:|64:ff9b::)(.+)$/.exec(lower);
  if (!match?.[1]) return null;
  const rest = match[1];
  if (isIP(rest) === 4) return rest;
  // Hex form, e.g. ::ffff:a9fe:a9fe.
  const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
  if (!hex?.[1] || !hex[2]) return null;
  const high = parseInt(hex[1], 16);
  const low = parseInt(hex[2], 16);
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join('.');
}

export function classifyAddress(address: string): AddressClass {
  const family = isIP(address);
  if (family === 0) return 'denied';
  if (family === 6) {
    const v4 = embeddedIpv4(address);
    if (v4) return classifyAddress(v4);
  }
  const type = family === 4 ? 'ipv4' : 'ipv6';
  if (DENIED.check(address, type)) return 'denied';
  if (PRIVATE.check(address, type)) return 'private';
  return 'public';
}

/**
 * Checks the base URL and every address its host resolves to, right before a request. Returns the
 * parsed URL; throws `EmbeddingUrlDeniedError` with the reason.
 */
export async function assertAllowedBaseUrl(
  baseUrl: string,
  lookup: Lookup = defaultLookup,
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
    try {
      addresses = (await lookup(host)).map((a) => a.address);
    } catch {
      throw new EmbeddingUrlDeniedError(
        `Cannot resolve the embeddings host ${host}.`,
      );
    }
    if (addresses.length === 0) {
      throw new EmbeddingUrlDeniedError(
        `Cannot resolve the embeddings host ${host}.`,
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
