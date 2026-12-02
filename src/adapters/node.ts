import { createGuard } from '../guard.js';
import type { Decision, GuardOptions } from '../types.js';

/** The slice of Node's `IncomingMessage` (and Express's `Request`) this middleware uses. */
export interface NodeRequestLike {
  headers: Record<string, string | string[] | undefined>;
  method?: string;
  url?: string;
  /** Express: the URL before mounting stripped a prefix. */
  originalUrl?: string;
  /** Express: honours `app.set('trust proxy', ...)`. */
  ip?: string;
  socket?: { remoteAddress?: string };
  /** Set by the middleware for requests it lets through: the guard's decision (`bot` is `null` for people). */
  aiBot?: Decision;
}

/** The slice of Node's `ServerResponse` this middleware uses. */
export interface NodeResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: string): unknown;
}

export interface NodeGuardOptions<Req extends NodeRequestLike = NodeRequestLike> extends GuardOptions {
  /**
   * Client IP for bot verification. Default: `req.ip` (Express, respects `trust proxy`), then the socket address.
   * Behind a proxy, set Express's `trust proxy` or pass your own function.
   */
  getIp?: (req: Req) => string | null | undefined;
}

const header = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const pathname = (url: string) => url.split(/[?#]/)[0] || '/';

/**
 * Middleware for Express, Connect, Polka and plain `node:http`.
 *
 * ```js
 * app.use(aiBotGuard({ block: ['training'] }));
 * ```
 *
 * With plain `node:http`: `http.createServer((req, res) => guard(req, res, () => app(req, res)))`.
 */
export function aiBotGuard<Req extends NodeRequestLike = NodeRequestLike>(options: NodeGuardOptions<Req> = {}) {
  const { getIp, ...guardOptions } = options;
  const guard = createGuard(guardOptions);
  return function aiBotGuardMiddleware(req: Req, res: NodeResponseLike, next: (err?: unknown) => void): void {
    const { decision, response } = guard.handle({
      method: req.method,
      path: pathname(req.originalUrl ?? req.url ?? '/'),
      userAgent: header(req.headers['user-agent']),
      ip: getIp ? getIp(req) : (req.ip ?? req.socket?.remoteAddress),
    });
    if (!response) {
      if (decision) req.aiBot = decision;
      return next();
    }
    res.statusCode = response.status;
    for (const [name, value] of Object.entries(response.headers)) res.setHeader(name, value);
    res.end(req.method?.toUpperCase() === 'HEAD' ? undefined : response.body);
  };
}

export { createGuard };
export type { Decision, GuardOptions };
export default aiBotGuard;
