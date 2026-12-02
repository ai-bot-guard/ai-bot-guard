import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGuard } from 'ai-bot-guard';

/** Parse robots.txt into { token: lines[] }. */
function parse(txt) {
  const rules = {};
  for (const block of txt.split(/\n\s*\n/)) {
    const lines = block.split('\n').filter((l) => l && !l.startsWith('#'));
    const tokens = lines.filter((l) => l.startsWith('User-agent:')).map((l) => l.slice(11).trim());
    const body = lines.filter((l) => !l.startsWith('User-agent:'));
    for (const t of tokens) rules[t] = body;
  }
  return rules;
}

describe('robotsTxt', () => {
  it('disallows blocked purposes and leaves allowed ones out', () => {
    const rules = parse(createGuard().robotsTxt());
    assert.deepEqual(rules.GPTBot, ['Disallow: /']);
    assert.deepEqual(rules.ClaudeBot, ['Disallow: /']);
    assert.equal(rules['OAI-SearchBot'], undefined);
  });

  it('mirrors per-bot overrides', () => {
    const rules = parse(createGuard({ bots: { gptbot: 'allow', 'oai-searchbot': 'block' } }).robotsTxt());
    assert.equal(rules.GPTBot, undefined);
    assert.deepEqual(rules['OAI-SearchBot'], ['Disallow: /']);
  });

  it('mirrors path rules with Allow/Disallow lines', () => {
    const rules = parse(
      createGuard({
        block: ['training'],
        paths: [
          { path: '/docs/*', block: [] },
          { path: '/api/*', block: ['all'] },
          { path: '/pricing', block: ['all'] },
        ],
      }).robotsTxt(),
    );
    assert.deepEqual(rules.GPTBot, ['Disallow: /', 'Allow: /docs/']);
    assert.deepEqual(rules['OAI-SearchBot'], ['Disallow: /api/', 'Disallow: /pricing$']);
  });

  it('appends custom text', () => {
    const txt = createGuard({
      robotsTxt: { append: 'User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n' },
    }).robotsTxt();
    assert.match(txt, /Sitemap: https:\/\/example\.com\/sitemap\.xml\n$/);
  });

  it('is empty of rules when nothing is blocked', () => {
    assert.doesNotMatch(createGuard({ block: [] }).robotsTxt(), /User-agent/);
  });
});
