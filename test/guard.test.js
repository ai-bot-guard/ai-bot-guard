import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { createGuard, publicIP } from 'ai-bot-guard';
import { BROWSER, OTHER_IP, officialIP, ua } from './helpers.js';

describe('decide: defaults', () => {
  const guard = createGuard();

  it('lets normal visitors through', () => {
    const d = guard.decide({ userAgent: BROWSER, ip: OTHER_IP, path: '/' });
    assert.equal(d.action, 'allow');
    assert.equal(d.reason, 'not-a-bot');
    assert.equal(d.bot, null);
  });

  it('handles a missing user-agent', () => {
    assert.equal(guard.decide({}).reason, 'not-a-bot');
  });

  it('blocks training bots by default', () => {
    const d = guard.decide({ userAgent: ua('gptbot'), path: '/' });
    assert.equal(d.action, 'block');
    assert.equal(d.reason, 'purpose');
    assert.equal(d.bot.id, 'gptbot');
  });

  it('blocks data-provider bots by default', () => {
    const d = guard.decide({ userAgent: ua('diffbot') });
    assert.equal(d.bot.purpose, 'data-provider');
    assert.equal(d.action, 'block');
  });

  it('allows AI search and user-triggered fetchers by default', () => {
    assert.equal(guard.decide({ userAgent: ua('oai-searchbot') }).action, 'allow');
    assert.equal(guard.decide({ userAgent: ua('perplexity-user') }).action, 'allow');
  });
});

describe('decide: verification', () => {
  const guard = createGuard({ block: [] });

  it('marks a bot from its official IP as verified', () => {
    const d = guard.decide({ userAgent: ua('oai-searchbot'), ip: officialIP('oai-searchbot') });
    assert.equal(d.verified, true);
    assert.equal(d.action, 'allow');
  });

  it('blocks a bot user-agent coming from the wrong IP', () => {
    const d = guard.decide({ userAgent: ua('oai-searchbot'), ip: OTHER_IP });
    assert.equal(d.spoofed, true);
    assert.equal(d.action, 'block');
    assert.equal(d.reason, 'spoofed');
  });

  it('accepts IPv4-mapped IPv6 addresses (Node often reports these)', () => {
    const d = guard.decide({ userAgent: ua('oai-searchbot'), ip: `::ffff:${officialIP('oai-searchbot')}` });
    assert.equal(d.verified, true);
  });

  it('does not flag bots as spoofed when the app only sees a proxy or private IP', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.5', '::1', '::ffff:127.0.0.1', 'fd00::5']) {
      const d = guard.decide({ userAgent: ua('oai-searchbot'), ip });
      assert.equal(d.verified, null, ip);
      assert.equal(d.spoofed, false, ip);
    }
  });

  it('ignores garbage IPs', () => {
    assert.equal(guard.decide({ userAgent: ua('oai-searchbot'), ip: 'not-an-ip' }).spoofed, false);
  });

  it('cannot verify bots without published ranges', () => {
    const d = guard.decide({ userAgent: ua('bytespider'), ip: OTHER_IP });
    assert.equal(d.verified, null);
    assert.equal(d.spoofed, false);
  });

  it('spoofed: "ignore" applies the normal rules instead', () => {
    const g = createGuard({ spoofed: 'ignore', block: [] });
    const d = g.decide({ userAgent: ua('oai-searchbot'), ip: OTHER_IP });
    assert.equal(d.spoofed, true);
    assert.equal(d.action, 'allow');
  });
});

describe('decide: rules', () => {
  it('per-bot rules override purposes, by id or by name', () => {
    const g = createGuard({ bots: { gptbot: 'allow', 'OAI-SearchBot': 'block' } });
    assert.deepEqual(
      [g.decide({ userAgent: ua('gptbot') }).action, g.decide({ userAgent: ua('gptbot') }).reason],
      ['allow', 'bot-rule'],
    );
    assert.equal(g.decide({ userAgent: ua('oai-searchbot') }).action, 'block');
  });

  it('spoof detection still wins over an allow rule', () => {
    const g = createGuard({ bots: { 'oai-searchbot': 'allow' } });
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), ip: OTHER_IP }).reason, 'spoofed');
  });

  it('path rules replace the global block list; first match wins', () => {
    const g = createGuard({
      block: ['training'],
      paths: [
        { path: '/docs/*', block: [] },
        { path: '/api/*', block: ['all'] },
        { path: '/api/public/*', block: [] }, // shadowed by /api/*
      ],
    });
    assert.equal(g.decide({ userAgent: ua('gptbot'), path: '/docs/intro' }).action, 'allow');
    assert.equal(g.decide({ userAgent: ua('gptbot'), path: '/blog/post' }).reason, 'purpose');
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/api/users' }).reason, 'path-rule');
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/api/public/x' }).action, 'block');
  });

  it('paths without * match exactly', () => {
    const g = createGuard({ block: [], paths: [{ path: '/pricing', block: ['all'] }] });
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/pricing' }).action, 'block');
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/pricing/team' }).action, 'allow');
  });

  it('treats regex characters in paths literally', () => {
    const g = createGuard({ block: [], paths: [{ path: '/a.b/*', block: ['all'] }] });
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/a.b/x' }).action, 'block');
    assert.equal(g.decide({ userAgent: ua('oai-searchbot'), path: '/aXb/x' }).action, 'allow');
  });

  it('block: ["all"] blocks every AI bot but not people', () => {
    const g = createGuard({ block: ['all'] });
    assert.equal(g.decide({ userAgent: ua('perplexity-user') }).action, 'block');
    assert.equal(g.decide({ userAgent: BROWSER }).action, 'allow');
  });
});

describe('rate limiting', () => {
  it('limits per bot and resets after the window', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
    const g = createGuard({ block: [], rateLimit: { max: 2, windowMs: 10_000 } });
    const req = { userAgent: ua('oai-searchbot') };

    assert.equal(g.decide(req).action, 'allow');
    assert.equal(g.decide(req).action, 'allow');
    const limited = g.decide(req);
    assert.equal(limited.action, 'rate-limit');
    assert.equal(limited.retryAfter, 10);

    // Another bot has its own budget.
    assert.equal(g.decide({ userAgent: ua('perplexity-user') }).action, 'allow');

    t.mock.timers.tick(10_000);
    assert.equal(g.decide(req).action, 'allow');
  });

  it('only limits the listed purposes, and never counts people', () => {
    const g = createGuard({ block: [], rateLimit: { max: 1, purposes: ['search'] } });
    for (let i = 0; i < 3; i++) assert.equal(g.decide({ userAgent: ua('perplexity-user') }).action, 'allow');
    for (let i = 0; i < 3; i++) assert.equal(g.decide({ userAgent: BROWSER }).action, 'allow');
    g.decide({ userAgent: ua('oai-searchbot') });
    assert.equal(g.decide({ userAgent: ua('oai-searchbot') }).action, 'rate-limit');
  });
});

describe('handle', () => {
  it('builds a 403 for blocked bots and nothing for allowed requests', () => {
    const g = createGuard();
    const blocked = g.handle({ userAgent: ua('gptbot'), path: '/' });
    assert.equal(blocked.response.status, 403);
    assert.equal(blocked.response.headers['x-ai-bot-guard'], 'blocked');
    assert.equal(g.handle({ userAgent: BROWSER }).response, null);
  });

  it('uses the custom status and message', () => {
    const g = createGuard({ status: 451, message: 'nope' });
    const { response } = g.handle({ userAgent: ua('gptbot') });
    assert.equal(response.status, 451);
    assert.equal(response.body, 'nope');
  });

  it('sends 429 with Retry-After when rate-limited', () => {
    const g = createGuard({ block: [], rateLimit: { max: 1 } });
    g.handle({ userAgent: ua('oai-searchbot') });
    const { response } = g.handle({ userAgent: ua('oai-searchbot') });
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers['retry-after']) > 0);
  });

  it('calls onBot for bots only, and survives a throwing hook', () => {
    const onBot = mock.fn(() => {
      throw new Error('logger down');
    });
    const g = createGuard({ onBot });
    assert.doesNotThrow(() => g.handle({ userAgent: ua('gptbot'), path: '/x' }));
    g.handle({ userAgent: BROWSER });
    assert.equal(onBot.mock.callCount(), 1);
    const event = onBot.mock.calls[0].arguments[0];
    assert.equal(event.bot.id, 'gptbot');
    assert.equal(event.enforced, true);
    assert.equal(event.request.path, '/x');
  });

  it('monitor mode reports but never blocks', () => {
    const events = [];
    const g = createGuard({ monitor: true, onBot: (e) => events.push(e) });
    assert.equal(g.handle({ userAgent: ua('gptbot') }).response, null);
    assert.equal(events[0].decision.action, 'block');
    assert.equal(events[0].enforced, false);
  });

  it('serves robots.txt only when enabled, only for GET/HEAD', () => {
    assert.equal(createGuard().handle({ path: '/robots.txt', userAgent: BROWSER }).response, null);
    const g = createGuard({ robotsTxt: { path: '/robots.txt' } });
    const r = g.handle({ path: '/robots.txt', method: 'GET' });
    assert.equal(r.response.status, 200);
    assert.match(r.response.body, /User-agent: GPTBot/);
    assert.equal(g.handle({ path: '/robots.txt', method: 'POST', userAgent: BROWSER }).response, null);
  });

  it('lets even blocked bots read robots.txt, so they learn the rules', () => {
    const g = createGuard({ robotsTxt: true });
    assert.equal(g.handle({ path: '/robots.txt', userAgent: ua('gptbot') }).response.status, 200);
  });
});

describe('option validation', () => {
  const bad = [
    [{ block: ['trainng'] }, /unknown purpose "trainng"/],
    [{ block: 'training' }, /must be an array/],
    [{ bots: { gtpbot: 'block' } }, /unknown bot "gtpbot"/],
    [{ bots: { gptbot: 'deny' } }, /must be "allow" or "block"/],
    [{ paths: [{ path: 'api/*', block: [] }] }, /must be a string starting with/],
    [{ rateLimit: { max: 0 } }, /rateLimit.max/],
    [{ status: 200 }, /status must be/],
    [{ spoofed: 'allow' }, /spoofed must be/],
  ];
  for (const [options, message] of bad) {
    it(`rejects ${JSON.stringify(options)}`, () => assert.throws(() => createGuard(options), message));
  }
});

describe('publicIP', () => {
  it('keeps public addresses and drops internal or invalid ones', () => {
    assert.equal(publicIP(' 8.8.8.8 '), '8.8.8.8');
    assert.equal(publicIP('2001:4860:4860::8888'), '2001:4860:4860::8888');
    for (const ip of [undefined, null, '', 'abc', '127.0.0.1', '100.64.0.1', 'fe80::1']) {
      assert.equal(publicIP(ip), undefined, String(ip));
    }
  });
});
