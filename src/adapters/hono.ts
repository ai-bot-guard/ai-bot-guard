import { createGuard } from '../guard.js';
import { ipFromHeaders } from '../ip.js';
import type { Decision, GuardOptions } from '../types.js';
import { toResponse } from './fetch.js';

/** The slice of Hono's `Context` this middleware uses, so `hono` is not a dependency. */
export interface HonoContextLike {
  req: { raw: Request; path: string; method: string; header(name: string): string | undefined };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Hono's `set` is typed per app; accept any.
  set: (key: any, value: any) => void;
}

/**
 * Add to your Hono `Variables` to type `c.get('aiBot')`:
 * `new Hono<{ Variables: AiBotVariables }>()`
 */
export interface AiBotVariables {
  aiBot: Decision;
}

export interface HonoGuardOptions<C extends HonoContextLike = HonoContextLike> extends GuardOptions {
  /**
   * Client IP for bot verification. Default: proxy headers (`cf-connecting-ip`, `x-real-ip`, `x-forwarded-for`).
   * On Node or Bun without a proxy, use Hono's `getConnInfo`: `getIp: (c) => getConnInfo(c).remote.address`.
   */
  getIp?: (c: C) => string | null | undefined;
}

/**
 * Hono middleware.
 *
 * ```ts
 * app.use('*', aiBotGuard({ block: ['training'] }));
 * ```
 */
export function aiBotGuard<C extends HonoContextLike>(options: HonoGuardOptions<C> = {}) {
  const { getIp, ...guardOptions } = options;
  const guard = createGuard(guardOptions);
  return async function aiBotGuardMiddleware(c: C, next: () => Promise<void>): Promise<Response | undefined> {
    const { decision, response } = guard.handle({
      method: c.req.method,
      path: c.req.path,
      userAgent: c.req.header('user-agent'),
      ip: getIp ? getIp(c) : ipFromHeaders((n) => c.req.header(n)),
    });
    if (response) return toResponse(response, c.req.method);
    if (decision) c.set('aiBot', decision);
    await next();
    return undefined;
  };
}

export { createGuard };
export type { Decision, GuardOptions };
export default aiBotGuard;
