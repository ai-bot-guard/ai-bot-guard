// Runtime smoke test for the fetch adapter. Runs unchanged on Node, Deno and Bun:
//   node test/smoke/fetch-runtime.mjs
//   bun test/smoke/fetch-runtime.mjs
//   deno run --allow-read --allow-env test/smoke/fetch-runtime.mjs
import { createFetchGuard } from '../../dist/adapters/fetch.js';

const guard = createFetchGuard({ robotsTxt: true });
const request = (path, userAgent) =>
  new Request(`https://example.com${path}`, { headers: { 'user-agent': userAgent } });

const checks = [
  ['person passes', guard(request('/', 'Mozilla/5.0 Firefox/130')) === null],
  ['AI search passes', guard(request('/', 'Mozilla/5.0 (compatible; OAI-SearchBot/1.4)')) === null],
  ['training bot is blocked', guard(request('/', 'Mozilla/5.0 (compatible; GPTBot/1.4)'))?.status === 403],
  ['robots.txt is served', (await guard(request('/robots.txt', 'curl/8'))?.text())?.includes('User-agent: GPTBot')],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
if (failed) throw new Error(`${failed} smoke check(s) failed`);
