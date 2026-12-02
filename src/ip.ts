import { createIPMatcher, parseIP } from 'ai-bots-db';

// Loopback, private, link-local, CGNAT and unique-local ranges. A request that appears to come from
// one of these went through a proxy we can't see past, so the real client IP is unknown.
const isInternal = createIPMatcher([
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.168.0.0/16',
  '::/128',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
]);

/**
 * Returns an IP worth verifying against official bot ranges, or `undefined`.
 * Invalid and internal addresses return `undefined` so a real bot behind a reverse proxy
 * is never flagged as spoofed just because the app sees the proxy's address.
 */
export function publicIP(ip: string | null | undefined): string | undefined {
  if (!ip) return undefined;
  const s = ip.trim();
  if (!parseIP(s) || isInternal(s)) return undefined;
  return s;
}

const IP_HEADERS = ['cf-connecting-ip', 'x-real-ip', 'x-forwarded-for'] as const;

/**
 * Client IP from common proxy headers. Only trustworthy when a proxy you control sets these
 * headers; otherwise pass your own `getIp`.
 */
export function ipFromHeaders(get: (name: string) => string | null | undefined): string | undefined {
  for (const name of IP_HEADERS) {
    const value = get(name);
    if (value) return value.split(',')[0]!.trim();
  }
  return undefined;
}
