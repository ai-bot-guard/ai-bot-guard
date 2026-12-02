<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ai-bot-guard/ai-bot-guard/main/assets/logo-dark.svg">
    <img src="https://raw.githubusercontent.com/ai-bot-guard/ai-bot-guard/main/assets/logo.svg" alt="AI Bot Guard" width="420">
  </picture>
</h1>

**Control AI bots on your website with one line of code.**

Block AI training, keep AI search, and catch fake bots.<br>
Free and open source. Works with Express, Hono, Next.js, Cloudflare Workers, Deno and Bun.

[![npm version](https://img.shields.io/npm/v/ai-bot-guard?color=cb3837&logo=npm)](https://www.npmjs.com/package/ai-bot-guard)
[![npm downloads](https://img.shields.io/npm/dm/ai-bot-guard?color=blue)](https://www.npmjs.com/package/ai-bot-guard)
[![CI](https://github.com/ai-bot-guard/ai-bot-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/ai-bot-guard/ai-bot-guard/actions/workflows/ci.yml)
[![bundle size](https://img.shields.io/bundlephobia/minzip/ai-bot-guard?label=size)](https://bundlephobia.com/package/ai-bot-guard)
[![types](https://img.shields.io/npm/types/ai-bot-guard)](https://www.npmjs.com/package/ai-bot-guard)
[![license](https://img.shields.io/npm/l/ai-bot-guard)](./LICENSE)
[![Powered by AI Bots DB](https://img.shields.io/badge/powered%20by-AI%20Bots%20DB-blueviolet)](https://github.com/ai-bots-db/ai-bots-db)

**175 AI bots · 95 companies · 3 adapters · 1 line to install · 0 config needed**

[Quick start](#quick-start) · [Frameworks](#frameworks) · [Options](#options) · [CLI](#cli) · [Recipes](./docs/recipes.md) · [FAQ](#faq) · [Contribute](#-get-involved) · [Sponsor](#-sponsors)

⭐ [Star this repo](https://github.com/ai-bot-guard/ai-bot-guard) to follow new releases · 🕵️ [Spotted a new bot?](https://github.com/ai-bots-db/ai-bots-db/issues/new/choose) · 💖 [Sponsor the project](https://github.com/sponsors/ckgiri)

</div>

---

```js
import { aiBotGuard } from 'ai-bot-guard/express';

app.use(aiBotGuard());
// ✋ GPTBot, ClaudeBot, CCBot, Bytespider…  → 403
// ✅ ChatGPT search, Claude search, Perplexity → allowed (you still show up in AI answers)
// ✅ Real people                              → never touched
```

## Why AI Bot Guard?

AI companies crawl the web to train models, and many sites never agreed to it. But blocking **every** AI bot also removes you from ChatGPT, Claude and Perplexity answers, which are a growing source of visitors.

AI Bot Guard lets you choose **by purpose**:

|                                                  | robots.txt only | User-agent blocklist | Cloudflare / Vercel toggle | **AI Bot Guard** |
| ------------------------------------------------ | :-------------: | :------------------: | :------------------------: | :--------------: |
| Stops bots that ignore robots.txt                |       ❌        |          ✅          |             ✅             |        ✅        |
| Block training, allow AI search                  |     manual      |        manual        |          partial           |        ✅        |
| Catches fake "GPTBot" scrapers                   |       ❌        |          ❌          |             ✅             | ✅ official IPs  |
| Per-path rules (`/api/*`, `/docs`)               |     manual      |          ❌          |             ❌             |        ✅        |
| Rate-limit allowed bots                          |       ❌        |          ❌          |          partial           |        ✅        |
| Works on any host                                |       ✅        |          ✅          |       their platform       |        ✅        |
| Logic in your code, version-controlled, testable |       ✅        |          ✅          |             ❌             |        ✅        |

## Features

- 🎯 **Rules by purpose:** `training`, `data-provider`, `search`, `user-fetch`, `agent`.
- 🕵️ **Spoof detection:** checks the client IP against each operator's official published ranges.
- 🗺️ **Per-path and per-bot rules:** open `/docs/*`, close `/api/*`, make exceptions for one bot.
- 🐢 **Rate limiting:** let AI search in without letting it hammer your server.
- 🤖 **robots.txt from the same rules:** polite bots are told; impolite ones are blocked.
- 👀 **Monitor mode:** see what would be blocked before turning enforcement on.
- 🪝 **`onBot` hook and `req.aiBot`:** log AI traffic, or serve bots different content.
- 🧰 **CLI:** test a user-agent against your rules, or generate robots.txt.
- 🪶 **Tiny and dependency-free:** only depends on [`ai-bots-db`](https://github.com/ai-bots-db/ai-bots-db), the open AI bot database. Runs anywhere `Request`/`Response` exist.
- 🔒 **Fails safe:** typos in options throw at startup instead of silently letting bots through. Private and proxy IPs never cause false "spoofed" blocks.

## Quick start

```sh
npm install ai-bot-guard
```

```js
import express from 'express';
import { aiBotGuard } from 'ai-bot-guard/express';

const app = express();
app.set('trust proxy', true); // behind a load balancer or proxy? This makes req.ip the real client IP.

app.use(
  aiBotGuard({
    block: ['training', 'data-provider'], // the default
    robotsTxt: true, // serve a matching /robots.txt
  }),
);
```

Not sure yet? Start with `monitor: true` and an `onBot` logger, watch your traffic for a few days, then switch enforcement on.

**Requirements:** Node.js 20.19+, or Deno, Bun, Cloudflare Workers and other edge runtimes. ESM package that also works with `require()`. Includes TypeScript types.

## Frameworks

<details open>
<summary><b>Express</b>, Connect, Polka, <code>node:http</code></summary>

```js
import { aiBotGuard } from 'ai-bot-guard/express';

app.use(aiBotGuard({ block: ['training'] }));

app.get('/', (req, res) => {
  if (req.aiBot?.bot) console.log(`${req.aiBot.bot.name} is reading the homepage`);
  res.send('Hello');
});
```

Plain `node:http`:

```js
const guard = aiBotGuard();
http.createServer((req, res) => guard(req, res, () => handler(req, res)));
```

</details>

<details>
<summary><b>Hono</b></summary>

```ts
import { Hono } from 'hono';
import { aiBotGuard, type AiBotVariables } from 'ai-bot-guard/hono';

const app = new Hono<{ Variables: AiBotVariables }>();
app.use('*', aiBotGuard({ block: ['training'] }));
app.get('/', (c) => c.text(c.get('aiBot')?.bot ? 'Hi bot' : 'Hi human'));
```

On Node or Bun without a proxy, pass the socket address: `getIp: (c) => getConnInfo(c).remote.address`.

</details>

<details>
<summary><b>Next.js</b> (middleware)</summary>

```ts
// middleware.ts
import { NextResponse, type NextRequest } from 'next/server';
import { createFetchGuard } from 'ai-bot-guard/fetch';

const guard = createFetchGuard({ block: ['training'] });

export function middleware(req: NextRequest) {
  return guard(req) ?? NextResponse.next();
}
```

</details>

<details>
<summary><b>Cloudflare Workers</b>, Deno, Bun, Vercel Edge</summary>

```ts
import { createFetchGuard } from 'ai-bot-guard/fetch';

const guard = createFetchGuard({
  block: ['training'],
  getIp: (req) => req.headers.get('cf-connecting-ip'),
});

export default {
  fetch: (request: Request) => guard(request) ?? fetch(request),
};
```

</details>

<details>
<summary><b>Anything else</b></summary>

```ts
import { createGuard } from 'ai-bot-guard';

const guard = createGuard({ block: ['training'] });
const decision = guard.decide({ userAgent, ip, path });
// → { action: 'block', reason: 'purpose', bot: { name: 'GPTBot', ... }, verified: true, spoofed: false }
```

Fastify, Nuxt, Astro, SvelteKit and Koa adapters are [planned](#roadmap). [Contributions welcome!](./CONTRIBUTING.md#writing-an-adapter)

</details>

## Options

```ts
aiBotGuard({
  block: ['training', 'data-provider'], // purposes blocked everywhere ('all' = every AI bot)
  bots: { gptbot: 'allow', bytespider: 'block' }, // per-bot overrides (id or name), highest priority
  paths: [
    { path: '/docs/*', block: [] }, // first match replaces `block` for that request
    { path: '/api/*', block: ['all'] },
  ],
  spoofed: 'block', // 'block' | 'ignore': UA claims a bot, IP is outside its official ranges
  rateLimit: { max: 60, windowMs: 60_000, purposes: ['search', 'user-fetch'] },
  robotsTxt: { path: '/robots.txt', append: 'Sitemap: https://example.com/sitemap.xml' },
  monitor: false, // true = decide and report, never block
  status: 403,
  message: 'Access denied: automated AI crawling is not permitted on this site.',
  onBot: ({ bot, decision, request, enforced }) => {},
  getIp: (req) => req.ip, // adapter option: where the client IP comes from
});
```

| Option      | Default                         | Description                                                                                          |
| ----------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `block`     | `['training', 'data-provider']` | Purposes to block. `'all'` matches every AI bot.                                                     |
| `bots`      | `{}`                            | `'allow'` or `'block'` a specific bot by id or name. Unknown ids throw.                              |
| `paths`     | `[]`                            | `{ path, block }` rules. `*` is a wildcard; no `*` means exact match. First match wins.              |
| `spoofed`   | `'block'`                       | What to do when a bot's IP is outside its official ranges.                                           |
| `rateLimit` | off                             | `{ max, windowMs = 60000, purposes = ['all'] }`, counted per bot, in memory. Over budget gets 429.   |
| `robotsTxt` | off                             | `true` or `{ path, append }`. Serves robots.txt generated from these rules.                          |
| `monitor`   | `false`                         | Report decisions via `onBot`, but never block.                                                       |
| `status`    | `403`                           | Status code for blocked bots (400–599).                                                              |
| `message`   | see above                       | Body for blocked bots.                                                                               |
| `onBot`     | none                            | Called for every AI bot request. Errors thrown inside are swallowed.                                 |
| `getIp`     | per adapter                     | Client IP source. Express: `req.ip`. Hono/fetch: `cf-connecting-ip`, `x-real-ip`, `x-forwarded-for`. |

### Bot purposes

| Purpose         | What it does                                     | Examples                                       | Blocked by default |
| --------------- | ------------------------------------------------ | ---------------------------------------------- | :----------------: |
| `training`      | Collects content to train AI models              | GPTBot, ClaudeBot, Google-Extended, Bytespider |         ✅         |
| `data-provider` | Builds datasets that others use or buy           | CCBot (Common Crawl), Diffbot, Omgili          |         ✅         |
| `search`        | Indexes pages for AI search answers              | OAI-SearchBot, Claude-SearchBot, PerplexityBot |         -          |
| `user-fetch`    | Fetches a page because a user asked an assistant | ChatGPT-User, Claude-User, Perplexity-User     |         -          |
| `agent`         | Browses and acts on a user's behalf              | ChatGPT Agent                                  |         -          |

The full, current list: `npx ai-bot-guard bots`, or browse [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db).

### How a request is decided

```
request
  │
  ├─ not an AI bot? ───────────────────────────────▶ allow   (people are never affected)
  ├─ claims a bot, but IP not in official ranges? ─▶ block   reason: spoofed
  ├─ `bots` rule for this bot? ────────────────────▶ allow / block   reason: bot-rule
  ├─ purpose in first matching `paths` rule? ──────▶ block   reason: path-rule
  ├─ purpose in `block`? ──────────────────────────▶ block   reason: purpose
  ├─ over `rateLimit`? ────────────────────────────▶ 429     reason: rate-limit
  └─ otherwise ────────────────────────────────────▶ allow   reason: allowed
```

## CLI

```console
$ npx ai-bot-guard check "Mozilla/5.0 (compatible; GPTBot/1.4)"
BLOCK  GPTBot by OpenAI
  purpose:  training
  reason:   purpose
  identity: unverified (no IP or no published ranges)
  docs:     https://platform.openai.com/docs/bots

$ npx ai-bot-guard check "OAI-SearchBot/1.4" --ip 203.0.113.7
BLOCK  OAI-SearchBot by OpenAI
  purpose:  search
  reason:   spoofed
  identity: NOT verified (spoofed)
  docs:     https://platform.openai.com/docs/bots

$ npx ai-bot-guard robots --block all --allow-bot oai-searchbot > public/robots.txt
$ npx ai-bot-guard bots --purpose search
```

`check` exits with code `0` when the request is allowed and `2` when it isn't, so it can be used in scripts and CI. Add `--json` for machine-readable output.

## FAQ

<details>
<summary><b>Will this block Google or Bing?</b></summary>

No. Regular search engine crawlers (Googlebot, Bingbot) are not AI bots and are never matched. `Google-Extended` is a robots.txt-only token that controls whether Google uses your content for Gemini training. It never makes requests itself, so it only appears in the generated robots.txt.

</details>

<details>
<summary><b>Can't scrapers just fake their user-agent?</b></summary>

Yes. A scraper pretending to be Chrome is outside what any user-agent-based tool can see. AI Bot Guard handles two things well: bots that identify themselves honestly (the big AI companies do), and scrapers that pretend to be a known AI bot, which are caught by checking official IP ranges. For anonymous scrapers, combine it with a WAF or behavioural bot protection.

</details>

<details>
<summary><b>Why is <code>verified</code> <code>null</code>?</b></summary>

Either the operator doesn't publish IP ranges for that bot, or no usable client IP was available. Private and loopback addresses (what your app sees behind a misconfigured proxy) are deliberately ignored, so real bots aren't blocked as "spoofed". Check `trust proxy` (Express) or `getIp`.

</details>

<details>
<summary><b>Does it slow my site down?</b></summary>

No. Normal requests do one case-insensitive substring scan of the user-agent against a few dozen patterns. IP checks only run for requests that claim to be an AI bot. No network calls are made at request time.

</details>

<details>
<summary><b>How do new bots get added?</b></summary>

Bot data comes from [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db). New bots there arrive as normal dependency updates. Run `npm update ai-bots-db` to pick them up.

</details>

<details>
<summary><b>I already have a robots.txt</b></summary>

Leave `robotsTxt` off (the default), and generate the AI section with `npx ai-bot-guard robots` to paste in. Or enable it and put your existing rules in `robotsTxt.append`.

</details>

## Roadmap

- [x] Purpose, bot and path rules, spoof detection, rate limiting, robots.txt
- [x] Express, Hono and fetch (Next.js, Workers, Deno, Bun) adapters
- [x] CLI: `check`, `robots`, `bots`
- [ ] Fastify, Nuxt/H3, Astro, SvelteKit and Koa adapters
- [ ] Pluggable rate-limit stores (Redis, Cloudflare KV, Upstash)
- [ ] `ai-bot-guard report access.log`: who is scraping your site?
- [ ] HTTP 402 pay-per-crawl responses
- [ ] Serve `llms.txt`
- [ ] Web Bot Auth (signed agent requests) verification

Have an idea? [Start a discussion](https://github.com/ai-bot-guard/ai-bot-guard/discussions).

## 🙌 Get involved

Every website that controls AI bots makes the web a little fairer for content creators. You don't need to be an expert to help.

| You have…                         | Do this                                                                                                                           | Time      |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------- |
| A strange bot in your logs        | [Report it to AI Bots DB](https://github.com/ai-bots-db/ai-bots-db/issues/new/choose) (just paste the log line)                   | 1 min     |
| AI Bot Guard running on your site | [Share your setup](https://github.com/ai-bot-guard/ai-bot-guard/discussions) so others can learn from it                          | 5 min     |
| A tip or a tricky setup           | Add a recipe to [docs/recipes.md](./docs/recipes.md)                                                                              | 15 min    |
| A favourite framework             | Write an adapter (about 40 lines). See [Writing an adapter](./CONTRIBUTING.md#writing-an-adapter)                                 | 1–2 hours |
| A bigger idea                     | Pick a [roadmap](#roadmap) item or a [good first issue](https://github.com/ai-bot-guard/ai-bot-guard/labels/good%20first%20issue) | a weekend |

See [CONTRIBUTING.md](./CONTRIBUTING.md) to get started. Everyone who contributes is listed below.

### Contributors

Thanks to everyone who makes AI Bot Guard better:

[![Contributors](https://contrib.rocks/image?repo=ai-bot-guard/ai-bot-guard)](https://github.com/ai-bot-guard/ai-bot-guard/graphs/contributors)

## 💖 Sponsors

AI Bot Guard is free and always will be. Sponsorship pays for keeping it reliable: new adapters, fast security fixes, keeping up with new AI bots, and support.

| Tier                | Per month | You get                                                         |
| ------------------- | --------- | --------------------------------------------------------------- |
| ☕ Supporter        | $5        | Our thanks and a sponsor badge on your GitHub profile           |
| 🌱 Backer           | $50       | Your name in this README                                        |
| 🚀 Sponsor          | $250      | Your logo in this README                                        |
| 🏛️ Founding sponsor | $1,000    | Large logo at the top of this README, plus a say in the roadmap |

**Especially valuable for:** hosting and CDN providers, web agencies, publishers and media companies, SaaS platforms, and security companies. If your business or your customers pay for AI crawler traffic, [become a sponsor](https://github.com/sponsors/ckgiri).

**Be the first sponsor and your logo goes right here.**

<!-- sponsors -->

## 🛡️ Show your support

Using AI Bot Guard on your site? Add the badge:

[![Protected by AI Bot Guard](https://img.shields.io/badge/protected%20by-AI%20Bot%20Guard-2ea44f)](https://github.com/ai-bot-guard/ai-bot-guard)

```md
[![Protected by AI Bot Guard](https://img.shields.io/badge/protected%20by-AI%20Bot%20Guard-2ea44f)](https://github.com/ai-bot-guard/ai-bot-guard)
```

Building a plugin, integration or product with AI Bot Guard? Tell us in [Discussions](https://github.com/ai-bot-guard/ai-bot-guard/discussions) and we'll list it here under **Built with AI Bot Guard**.

## Related

- [**AI Bots DB**](https://github.com/ai-bots-db/ai-bots-db): every AI bot on the web, in one open list. The data that powers AI Bot Guard. Missing a bot? Add it there and every AI Bot Guard user gets it.

## Security

Please report vulnerabilities privately. See [SECURITY.md](./SECURITY.md), which also lists the known limitations of user-agent based detection.

## License

[MIT](./LICENSE). Bot data from [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db).
