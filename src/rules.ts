import { DEFAULT_BLOCK, PURPOSES, getBot } from 'ai-bots-db';
import type {
  BotRule,
  GuardOptions,
  PathRule,
  Purpose,
  PurposeList,
  RateLimitOptions,
  RobotsTxtOptions,
} from './types.js';

export interface CompiledPathRule extends PathRule {
  test(path: string): boolean;
}

export interface CompiledOptions {
  block: PurposeList;
  bots: Map<string, BotRule>;
  paths: CompiledPathRule[];
  spoofed: 'block' | 'ignore';
  rateLimit: Required<RateLimitOptions> | null;
  robotsTxt: Required<RobotsTxtOptions> | null;
  monitor: boolean;
  status: number;
  message: string;
  onBot: GuardOptions['onBot'];
}

export const DEFAULT_MESSAGE = 'Access denied: automated AI crawling is not permitted on this site.\n';

export function hasPurpose(list: PurposeList, purpose: Purpose): boolean {
  return list.includes('all') || list.includes(purpose);
}

/** `"/api/*"` → `/^\/api\/.*$/`. Only `*` is special. */
export function globToRegExp(pattern: string): RegExp {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${source}$`);
}

function checkPurposes(list: unknown, where: string): PurposeList {
  if (!Array.isArray(list)) throw new TypeError(`ai-bot-guard: ${where} must be an array of purposes`);
  for (const p of list) {
    if (p !== 'all' && !(PURPOSES as readonly string[]).includes(p)) {
      throw new TypeError(`ai-bot-guard: unknown purpose "${p}" in ${where}. Use one of: all, ${PURPOSES.join(', ')}`);
    }
  }
  return list as PurposeList;
}

function checkPositiveInt(value: unknown, where: string): number {
  if (!Number.isInteger(value) || (value as number) <= 0) {
    throw new TypeError(`ai-bot-guard: ${where} must be a positive integer`);
  }
  return value as number;
}

/** Validate options once, up front, so typos fail at startup instead of silently letting bots through. */
export function compileOptions(options: GuardOptions = {}): CompiledOptions {
  const block = options.block === undefined ? DEFAULT_BLOCK : checkPurposes(options.block, 'block');

  const bots = new Map<string, BotRule>();
  for (const [key, rule] of Object.entries(options.bots ?? {})) {
    const bot = getBot(key);
    if (!bot)
      throw new TypeError(`ai-bot-guard: unknown bot "${key}" in bots. See https://github.com/ai-bots-db/ai-bots-db`);
    if (rule !== 'allow' && rule !== 'block') {
      throw new TypeError(`ai-bot-guard: bots.${key} must be "allow" or "block"`);
    }
    bots.set(bot.id, rule);
  }

  const paths = (options.paths ?? []).map((rule, i) => {
    if (typeof rule?.path !== 'string' || !rule.path.startsWith('/')) {
      throw new TypeError(`ai-bot-guard: paths[${i}].path must be a string starting with "/"`);
    }
    checkPurposes(rule.block, `paths[${i}].block`);
    const re = globToRegExp(rule.path);
    return { path: rule.path, block: rule.block, test: (p: string) => re.test(p) };
  });

  const spoofed = options.spoofed ?? 'block';
  if (spoofed !== 'block' && spoofed !== 'ignore')
    throw new TypeError('ai-bot-guard: spoofed must be "block" or "ignore"');

  let rateLimit: CompiledOptions['rateLimit'] = null;
  if (options.rateLimit) {
    rateLimit = {
      max: checkPositiveInt(options.rateLimit.max, 'rateLimit.max'),
      windowMs: checkPositiveInt(options.rateLimit.windowMs ?? 60_000, 'rateLimit.windowMs'),
      purposes: checkPurposes(options.rateLimit.purposes ?? ['all'], 'rateLimit.purposes'),
    };
  }

  let robotsTxt: CompiledOptions['robotsTxt'] = null;
  if (options.robotsTxt) {
    const o = options.robotsTxt === true ? {} : options.robotsTxt;
    robotsTxt = { path: o.path ?? '/robots.txt', append: o.append ?? '' };
  }

  const status = options.status ?? 403;
  if (!Number.isInteger(status) || status < 400 || status > 599) {
    throw new TypeError('ai-bot-guard: status must be an HTTP error status (400-599)');
  }

  return {
    block,
    bots,
    paths,
    spoofed,
    rateLimit,
    robotsTxt,
    monitor: options.monitor ?? false,
    status,
    message: options.message ?? DEFAULT_MESSAGE,
    onBot: options.onBot,
  };
}
