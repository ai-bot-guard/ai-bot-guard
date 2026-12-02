# Recipes

Copy-paste setups for common goals. All examples use Express; the options are the same for every adapter.

- [Block AI training, keep AI search (recommended)](#block-ai-training-keep-ai-search)
- [Block every AI bot](#block-every-ai-bot)
- [Try it safely first: monitor mode](#try-it-safely-first-monitor-mode)
- [Open docs to AI, protect everything else](#open-docs-to-ai-protect-everything-else)
- [Protect an API or paid content](#protect-an-api-or-paid-content)
- [Allow one company, block the rest](#allow-one-company-block-the-rest)
- [Stop AI search bots from hammering the server](#stop-ai-search-bots-from-hammering-the-server)
- [Log AI traffic to your analytics](#log-ai-traffic-to-your-analytics)
- [Serve AI bots a lighter page](#serve-ai-bots-a-lighter-page)
- [Behind Cloudflare, Nginx or a load balancer](#behind-cloudflare-nginx-or-a-load-balancer)
- [Keep your own robots.txt](#keep-your-own-robotstxt)
- [Use 451 instead of 403](#use-451-instead-of-403)
- [Check rules in CI](#check-rules-in-ci)

## Block AI training, keep AI search

The default. Training crawlers and dataset builders are blocked; ChatGPT, Claude and Perplexity can still find and cite you.

```js
app.use(aiBotGuard({ robotsTxt: true }));
```

## Block every AI bot

```js
app.use(aiBotGuard({ block: ['all'], robotsTxt: true }));
```

You will disappear from AI search answers and from pages users ask assistants to read.

## Try it safely first: monitor mode

Nothing is blocked; every decision is reported. Run it for a few days, then remove `monitor`.

```js
app.use(
  aiBotGuard({
    monitor: true,
    onBot: ({ bot, decision, request }) =>
      console.log(JSON.stringify({ bot: bot.id, wouldDo: decision.action, why: decision.reason, path: request.path })),
  }),
);
```

## Open docs to AI, protect everything else

Being quoted by AI assistants is good for documentation and bad for paid content.

```js
app.use(
  aiBotGuard({
    block: ['all'],
    paths: [{ path: '/docs/*', block: [] }],
    robotsTxt: true,
  }),
);
```

The generated robots.txt mirrors this with `Disallow: /` plus `Allow: /docs/`.

## Protect an API or paid content

```js
app.use(
  aiBotGuard({
    paths: [
      { path: '/api/*', block: ['all'] },
      { path: '/premium/*', block: ['all'] },
    ],
  }),
);
```

Rules are checked in order and the first match wins, so put specific paths before general ones.

## Allow one company, block the rest

```js
app.use(
  aiBotGuard({
    block: ['all'],
    bots: { 'oai-searchbot': 'allow', 'chatgpt-user': 'allow' },
  }),
);
```

List ids with `npx ai-bot-guard bots`. Spoofed bots are still blocked even when allowed by id.

## Stop AI search bots from hammering the server

```js
app.use(
  aiBotGuard({
    rateLimit: { max: 120, windowMs: 60_000, purposes: ['search', 'user-fetch'] },
  }),
);
```

Over the limit, bots get `429 Too Many Requests` with `Retry-After`. Counters are per process; with several instances each has its own budget.

## Log AI traffic to your analytics

```js
app.use(
  aiBotGuard({
    onBot: ({ bot, decision, request }) => {
      analytics.track('ai_bot', {
        bot: bot.name,
        company: bot.operator.name,
        purpose: bot.purpose,
        action: decision.action,
        verified: decision.verified,
        path: request.path,
      });
    },
  }),
);
```

`onBot` runs synchronously on every AI bot request. Keep it fast and queue heavy work. Errors thrown inside it are ignored so logging can't take your site down.

## Serve AI bots a lighter page

Allowed bots pass through with the decision attached:

```js
app.get('/article/:id', (req, res) => {
  if (req.aiBot?.bot) return res.send(renderPlainText(req.params.id)); // no ads, scripts or images
  res.send(renderFullPage(req.params.id));
});
```

In Hono: `c.get('aiBot')`.

## Behind Cloudflare, Nginx or a load balancer

Spoof detection needs the real client IP.

**Express:** tell Express which proxies to trust.

```js
app.set('trust proxy', 1); // one proxy hop; see https://expressjs.com/en/guide/behind-proxies.html
```

**Cloudflare in front of anything:** use the header Cloudflare sets and clients can't forge.

```js
aiBotGuard({ getIp: (req) => req.headers['cf-connecting-ip'] });
```

If the app only sees private addresses (`10.x`, `127.0.0.1`…), AI Bot Guard skips IP verification instead of wrongly blocking bots. Everything else still works.

## Keep your own robots.txt

Generate the AI section once and paste it into your file:

```sh
npx ai-bot-guard robots --block training,data-provider >> public/robots.txt
```

Or let AI Bot Guard serve the whole file and append your rules:

```js
aiBotGuard({
  robotsTxt: {
    append: ['User-agent: *', 'Disallow: /admin/', '', 'Sitemap: https://example.com/sitemap.xml'].join('\n'),
  },
});
```

## Use 451 instead of 403

```js
aiBotGuard({
  status: 451, // Unavailable For Legal Reasons
  message: 'Content on this site may not be used for AI training. Licensing: licensing@example.com\n',
});
```

## Check rules in CI

`check` exits with `0` (allowed) or `2` (blocked or rate-limited):

```sh
npx ai-bot-guard check "GPTBot/1.4" && exit 1 || echo "GPTBot is blocked ✔"
npx ai-bot-guard check "OAI-SearchBot/1.4" || exit 1
```
