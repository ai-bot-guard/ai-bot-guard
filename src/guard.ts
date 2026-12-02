import { check } from 'ai-bots-db';
import { publicIP } from './ip.js';
import { createRateLimiter } from './rate-limit.js';
import { buildRobotsTxt } from './robots.js';
import { compileOptions, hasPurpose } from './rules.js';
import type { Decision, Guard, GuardOptions, GuardRequest, GuardResponse, HandleResult } from './types.js';

const TEXT = 'text/plain; charset=utf-8';

/**
 * Create a framework-neutral guard. Adapters (`ai-bot-guard/express`, `/hono`, `/fetch`) wrap this.
 *
 * Rule order for a detected AI bot:
 * 1. spoofed (UA claims a bot, IP outside its official ranges) → `spoofed` option
 * 2. `bots` override → allow or block
 * 3. first matching `paths` rule, else the global `block` list → block by purpose
 * 4. `rateLimit` → 429 when over budget
 * 5. allow
 */
export function createGuard(options: GuardOptions = {}): Guard {
  const o = compileOptions(options);
  const limiter = o.rateLimit ? createRateLimiter(o.rateLimit.max, o.rateLimit.windowMs) : null;
  let robots: string | null = null;

  function decide(req: GuardRequest): Decision {
    const result = check({ userAgent: req.userAgent ?? null, ip: publicIP(req.ip) ?? null });
    const { bot, verified, spoofed } = result;
    if (!bot) return { action: 'allow', reason: 'not-a-bot', bot: null, verified: null, spoofed: false };

    const base = { bot, verified, spoofed };
    if (spoofed && o.spoofed === 'block') return { ...base, action: 'block', reason: 'spoofed' };

    const rule = o.bots.get(bot.id);
    if (rule) return { ...base, action: rule, reason: 'bot-rule' };

    const path = req.path || '/';
    const pathRule = o.paths.find((p) => p.test(path));
    if (hasPurpose(pathRule ? pathRule.block : o.block, bot.purpose)) {
      return { ...base, action: 'block', reason: pathRule ? 'path-rule' : 'purpose' };
    }

    if (limiter && hasPurpose(o.rateLimit!.purposes, bot.purpose)) {
      const hit = limiter.hit(bot.id);
      if (!hit.ok) return { ...base, action: 'rate-limit', reason: 'rate-limit', retryAfter: hit.retryAfter };
    }

    return { ...base, action: 'allow', reason: 'allowed' };
  }

  function robotsTxt(): string {
    return (robots ??= buildRobotsTxt(o));
  }

  function respond(decision: Decision): GuardResponse | null {
    if (o.monitor || decision.action === 'allow') return null;
    if (decision.action === 'rate-limit') {
      return {
        status: 429,
        headers: { 'content-type': TEXT, 'retry-after': String(decision.retryAfter), 'x-ai-bot-guard': 'rate-limited' },
        body: 'Too many requests from this AI crawler. Please slow down.\n',
      };
    }
    return { status: o.status, headers: { 'content-type': TEXT, 'x-ai-bot-guard': 'blocked' }, body: o.message };
  }

  function handle(req: GuardRequest): HandleResult {
    const method = (req.method ?? 'GET').toUpperCase();
    if (o.robotsTxt && req.path === o.robotsTxt.path && (method === 'GET' || method === 'HEAD')) {
      return { decision: null, response: { status: 200, headers: { 'content-type': TEXT }, body: robotsTxt() } };
    }

    const decision = decide(req);
    const response = respond(decision);
    if (decision.bot && o.onBot) {
      try {
        o.onBot({ bot: decision.bot, decision, request: req, enforced: response !== null });
      } catch {
        // A logging hook must never take the site down.
      }
    }
    return { decision, response };
  }

  return { decide, handle, robotsTxt };
}
