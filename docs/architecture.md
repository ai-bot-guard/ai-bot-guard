# Architecture

AI Bot Guard is split into three layers. Most contributions touch only one.

```
┌──────────────────────────────────────────────────────────────┐
│ Adapters        express/node · hono · fetch · (yours)        │  framework request → GuardRequest
│                 src/adapters/*.ts                            │  GuardResponse → framework response
├──────────────────────────────────────────────────────────────┤
│ Guard           createGuard() → decide() / handle()          │  rules, rate limit, robots.txt,
│                 src/guard.ts, rules.ts, robots.ts, ip.ts     │  onBot, monitor mode
├──────────────────────────────────────────────────────────────┤
│ Bot data        ai-bots-db (separate package)                │  who is this bot? is the IP official?
└──────────────────────────────────────────────────────────────┘
```

## Bot data: `ai-bots-db`

Everything about _who_ a bot is lives in [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db): user-agent patterns, purposes, operators, robots.txt tokens and official IP ranges. AI Bot Guard uses its `check()` to identify a request and verify its IP. Keeping data separate means:

- new bots ship as dependency updates, without an AI Bot Guard release;
- other tools (nginx configs, Python, analytics) share the same data.

## Guard: `createGuard(options)`

`compileOptions()` (rules.ts) validates and normalises options once, at startup. Invalid options throw, because silently ignoring a typo like `block: ['trainng']` would let bots through.

`decide(request)` is the core. It is synchronous, does no I/O, and returns a `Decision`:

1. `publicIP()` drops invalid, private and loopback addresses. Behind a misconfigured proxy the app sees the proxy's private IP, and verifying that would wrongly mark real bots as spoofed.
2. `check()` from ai-bots-db identifies the bot by user-agent and verifies the IP.
3. Rules apply in a fixed order: spoofed → per-bot → path/purpose → rate limit → allow.

`handle(request)` wraps `decide()` for adapters: it serves robots.txt, calls `onBot`, applies monitor mode and builds a framework-neutral `GuardResponse` (`{ status, headers, body }`), or `null` to continue.

`robotsTxt()` (robots.ts) builds robots.txt from the same compiled rules, grouping bots with identical rules. It is built once and cached.

## Adapters

An adapter only translates. It extracts `{ method, path, userAgent, ip }`, calls `guard.handle()`, then sends the response or continues and attaches the decision (`req.aiBot`, `c.set('aiBot')`).

Adapters describe the framework types they use (`NodeRequestLike`, `HonoContextLike`) instead of importing them, so frameworks are never runtime or type dependencies.

## Design decisions

| Decision                           | Why                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Synchronous `decide()`             | Runs on every request; no promises or I/O keeps it fast and usable everywhere. Async stores (Redis) will be opt-in.            |
| First matching path rule wins      | Predictable and easy to explain. robots.txt uses longest-match, so the docs recommend non-overlapping or specific-first rules. |
| Rate limit keyed by bot, not by IP | Large crawlers spread across many IPs; the useful budget is "how hard is GPTBot hitting me", not one address.                  |
| Spoofed bots blocked by default    | A request claiming to be GPTBot from a non-OpenAI IP is a scraper hiding behind a trusted name.                                |
| ESM only, `require()` supported    | Node 20.19+ can `require()` ESM, so one build serves both without dual-package hazards.                                        |
| `onBot` errors swallowed           | Logging must never take a site down.                                                                                           |

## Tests

Tests are plain `node:test` files that import the built package by name (`ai-bot-guard`, `ai-bot-guard/express`…), so they exercise the real `exports` map that users get. Adapter tests run real Express servers and real Hono apps. `test/smoke/` runs the fetch adapter on Node, Deno and Bun in CI.
