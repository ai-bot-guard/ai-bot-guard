import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { Hono } from 'hono';
import { aiBotGuard as expressGuard } from 'ai-bot-guard/express';
import { createFetchGuard } from 'ai-bot-guard/fetch';
import { aiBotGuard as honoGuard } from 'ai-bot-guard/hono';
import { BROWSER, OTHER_IP, officialIP, ua } from './helpers.js';

describe('express adapter', () => {
  let server;
  let base;
  const events = [];

  before(async () => {
    const app = express();
    app.set('trust proxy', true);
    app.use(expressGuard({ robotsTxt: true, onBot: (e) => events.push(e) }));
    // Mounted router: the guard must see the full path, not the stripped one.
    const router = express.Router();
    router.use(expressGuard({ block: [], paths: [{ path: '/admin/*', block: ['all'] }] }));
    router.use((_req, res) => res.send('admin'));
    app.use('/admin', router);
    app.use((req, res) => res.send(req.aiBot?.bot ? `hello ${req.aiBot.bot.id}` : 'hello'));
    server = app.listen(0);
    await once(server, 'listening');
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());

  const get = (path, headers = {}) => fetch(base + path, { headers });

  it('lets people through', async () => {
    const res = await get('/', { 'user-agent': BROWSER });
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'hello');
  });

  it('exposes the decision to the app as req.aiBot', async () => {
    const res = await get('/', { 'user-agent': ua('perplexity-user') });
    assert.equal(await res.text(), 'hello perplexity-user');
  });

  it('blocks training bots with 403', async () => {
    const res = await get('/article?x=1', { 'user-agent': ua('gptbot') });
    assert.equal(res.status, 403);
    assert.equal(res.headers.get('x-ai-bot-guard'), 'blocked');
    assert.equal(events.at(-1).request.path, '/article');
  });

  it('verifies the IP from X-Forwarded-For when trust proxy is on', async () => {
    const real = await get('/', { 'user-agent': ua('oai-searchbot'), 'x-forwarded-for': officialIP('oai-searchbot') });
    assert.equal(real.status, 200);
    assert.equal(events.at(-1).decision.verified, true);

    const fake = await get('/', { 'user-agent': ua('oai-searchbot'), 'x-forwarded-for': OTHER_IP });
    assert.equal(fake.status, 403);
    assert.equal(events.at(-1).decision.reason, 'spoofed');
  });

  it('does not flag a bot as spoofed from a loopback socket address', async () => {
    const res = await get('/', { 'user-agent': ua('oai-searchbot') });
    assert.equal(res.status, 200);
  });

  it('serves robots.txt', async () => {
    const res = await get('/robots.txt');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/plain/);
    assert.match(await res.text(), /User-agent: GPTBot\n/);
  });

  it('sees the full URL inside mounted routers', async () => {
    const res = await get('/admin/users', { 'user-agent': ua('oai-searchbot') });
    assert.equal(res.status, 403);
  });
});

describe('node:http adapter', () => {
  it('works without Express', async () => {
    const guard = expressGuard();
    const server = http.createServer((req, res) => guard(req, res, () => res.end('ok')));
    server.listen(0);
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/`;
    try {
      assert.equal((await fetch(url, { headers: { 'user-agent': ua('claudebot') } })).status, 403);
      const head = await fetch(url, { method: 'HEAD', headers: { 'user-agent': ua('claudebot') } });
      assert.equal(head.status, 403);
      assert.equal(await (await fetch(url, { headers: { 'user-agent': BROWSER } })).text(), 'ok');
    } finally {
      server.close();
    }
  });
});

describe('hono adapter', () => {
  const app = new Hono();
  app.use('*', honoGuard({ rateLimit: { max: 1 }, robotsTxt: true }));
  app.get('*', (c) => c.text('hello'));

  it('lets people through and blocks training bots', async () => {
    assert.equal((await app.request('/', { headers: { 'user-agent': BROWSER } })).status, 200);
    const res = await app.request('/', { headers: { 'user-agent': ua('gptbot') } });
    assert.equal(res.status, 403);
  });

  it('reads the IP from proxy headers', async () => {
    const res = await app.request('/', {
      headers: { 'user-agent': ua('perplexity-user'), 'cf-connecting-ip': OTHER_IP },
    });
    assert.equal(res.status, 403);
  });

  it('rate-limits allowed bots with 429', async () => {
    const headers = { 'user-agent': ua('oai-searchbot') };
    assert.equal((await app.request('/', { headers })).status, 200);
    const res = await app.request('/', { headers });
    assert.equal(res.status, 429);
    assert.ok(res.headers.get('retry-after'));
  });

  it('serves robots.txt', async () => {
    assert.match(await (await app.request('/robots.txt')).text(), /GPTBot/);
  });

  it("exposes the decision as c.get('aiBot')", async () => {
    const a = new Hono();
    a.use('*', honoGuard());
    a.get('*', (c) => c.text(c.get('aiBot')?.bot?.id ?? 'person'));
    assert.equal(await (await a.request('/', { headers: { 'user-agent': ua('claude-user') } })).text(), 'claude-user');
    assert.equal(await (await a.request('/', { headers: { 'user-agent': BROWSER } })).text(), 'person');
  });

  it('supports a custom getIp', async () => {
    const a = new Hono();
    a.use('*', honoGuard({ block: [], getIp: () => officialIP('oai-searchbot') }));
    a.get('*', (c) => c.text('ok'));
    assert.equal(
      (await a.request('/', { headers: { 'user-agent': ua('oai-searchbot'), 'x-forwarded-for': OTHER_IP } })).status,
      200,
    );
  });
});

describe('fetch adapter', () => {
  const guard = createFetchGuard({ block: ['training'], paths: [{ path: '/api/*', block: ['all'] }] });
  const req = (path, userAgent, init = {}) =>
    new Request(`https://example.com${path}`, { ...init, headers: { 'user-agent': userAgent } });

  it('returns null to continue, or a Response to send', async () => {
    assert.equal(guard(req('/', BROWSER)), null);
    assert.equal(guard(req('/', ua('oai-searchbot'))), null);
    const res = guard(req('/', ua('gptbot')));
    assert.equal(res.status, 403);
    assert.match(await res.text(), /not permitted/);
  });

  it('applies path rules', () => {
    assert.equal(guard(req('/api/v1', ua('oai-searchbot'))).status, 403);
  });

  it('sends no body for HEAD', async () => {
    const res = guard(req('/', ua('gptbot'), { method: 'HEAD' }));
    assert.equal(res.status, 403);
    assert.equal(await res.text(), '');
  });
});
