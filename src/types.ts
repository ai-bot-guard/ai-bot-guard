import type { Bot, Purpose } from 'ai-bots-db';

export type { Bot, Purpose };

/** A list of bot purposes. `"all"` matches every AI bot. */
export type PurposeList = ReadonlyArray<Purpose | 'all'>;

/** What to do with a specific bot, regardless of its purpose. */
export type BotRule = 'allow' | 'block';

export interface PathRule {
  /** Path pattern. `*` matches any characters, e.g. `"/api/*"`. Without `*` the match is exact. */
  path: string;
  /** Purposes to block on matching paths. Replaces the global `block` list there. `[]` allows all bots. */
  block: PurposeList;
}

export interface RateLimitOptions {
  /** Maximum requests per bot per window. */
  max: number;
  /** Window length in milliseconds. Default: `60000` (1 minute). */
  windowMs?: number;
  /** Purposes to rate-limit (bots that are not blocked). Default: `["all"]`. */
  purposes?: PurposeList;
}

export interface RobotsTxtOptions {
  /** Path to serve the generated robots.txt on. Default: `"/robots.txt"`. */
  path?: string;
  /** Extra text appended to the generated file, e.g. your own rules or a `Sitemap:` line. */
  append?: string;
}

export interface GuardOptions {
  /** Bot purposes to block everywhere. Default: `["training", "data-provider"]`. */
  block?: PurposeList;
  /** Per-bot overrides by id or name, e.g. `{ gptbot: "allow", bytespider: "block" }`. Highest priority. */
  bots?: Readonly<Record<string, BotRule>>;
  /** Per-path rules. The first matching rule replaces the global `block` list for that request. */
  paths?: readonly PathRule[];
  /**
   * Bots whose user-agent claims to be a known AI bot but whose IP is outside its official ranges.
   * `"block"` (default) rejects them; `"ignore"` treats them like the real bot.
   */
  spoofed?: 'block' | 'ignore';
  /** Rate-limit bots that are not blocked. Counted per bot, in memory. */
  rateLimit?: RateLimitOptions;
  /** Serve a robots.txt generated from these same rules. Default: off. */
  robotsTxt?: boolean | RobotsTxtOptions;
  /** Monitor mode: run every rule and call `onBot`, but never block or rate-limit. Default: `false`. */
  monitor?: boolean;
  /** HTTP status for blocked bots. Default: `403`. */
  status?: number;
  /** Response body for blocked bots. */
  message?: string;
  /** Called for every request from an AI bot, after the decision is made. Errors thrown here are ignored. */
  onBot?: (event: BotEvent) => void;
}

/** The parts of an HTTP request the guard looks at. */
export interface GuardRequest {
  userAgent?: string | null;
  ip?: string | null;
  path?: string | null;
  method?: string | null;
}

export type Action = 'allow' | 'block' | 'rate-limit';

export type Reason =
  | 'not-a-bot' // no AI bot detected
  | 'spoofed' // user-agent claims a bot, IP is outside its official ranges
  | 'bot-rule' // matched an entry in `bots`
  | 'path-rule' // blocked by a rule in `paths`
  | 'purpose' // blocked by the global `block` list
  | 'rate-limit' // over the `rateLimit` budget
  | 'allowed'; // AI bot, no rule blocks it

export interface Decision {
  action: Action;
  reason: Reason;
  /** The detected bot, or `null` for normal visitors. */
  bot: Bot | null;
  /** `true`: IP is in the bot's official ranges. `false`: it is not. `null`: could not verify. */
  verified: boolean | null;
  spoofed: boolean;
  /** Seconds until the rate-limit window resets (only when `action` is `"rate-limit"`). */
  retryAfter?: number;
}

export interface BotEvent {
  bot: Bot;
  decision: Decision;
  request: GuardRequest;
  /** `false` when the decision was not applied (monitor mode, or the bot was allowed). */
  enforced: boolean;
}

/** A framework-neutral HTTP response the adapters turn into a real one. */
export interface GuardResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface HandleResult {
  /** `null` when the request was for the generated robots.txt. */
  decision: Decision | null;
  /** `null` means "continue to the app". */
  response: GuardResponse | null;
}

export interface Guard {
  /** Decide what to do with a request. Pure apart from the rate-limit counter; never calls `onBot`. */
  decide(request: GuardRequest): Decision;
  /** Decide, call `onBot`, and build the response to send (or `null` to continue). Used by the adapters. */
  handle(request: GuardRequest): HandleResult;
  /** The robots.txt generated from the guard's rules. */
  robotsTxt(): string;
}
