import { createGuard } from '../guard.js';
import { ipFromHeaders } from '../ip.js';
import type { Decision, GuardOptions, GuardResponse } from '../types.js';

export interface FetchGuardOptions extends GuardOptions {
  /**
   * Client IP for bot verification. Default: `cf-connecting-ip`, `x-real-ip`, then the first
   * `x-forwarded-for` entry. Override this unless a proxy you control sets those headers.
   */
  getIp?: (request: Request) => string | null | undefined;
}

export function toResponse(r: GuardResponse, method: string): Response {
  return new Response(method.toUpperCase() === 'HEAD' ? null : r.body, { status: r.status, headers: r.headers });
}

/**
 * Guard for runtimes built on the Fetch API: Next.js middleware, Cloudflare Workers, Deno, Bun, Vercel Edge.
 * Returns a `Response` to send, or `null` to let the request through.
 *
 * ```ts
 * const guard = createFetchGuard({ block: ['training'] });
 * export function middleware(req: Request) { return guard(req) ?? NextResponse.next(); }
 * ```
 */
export function createFetchGuard(options: FetchGuardOptions = {}): (request: Request) => Response | null {
  const { getIp, ...guardOptions } = options;
  const guard = createGuard(guardOptions);
  return (request) => {
    const { response } = guard.handle({
      method: request.method,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent'),
      ip: getIp ? getIp(request) : ipFromHeaders((n) => request.headers.get(n)),
    });
    return response ? toResponse(response, request.method) : null;
  };
}

export { createGuard };
export type { Decision, GuardOptions };
