# Contributing to AI Bot Guard

Thanks for helping! Every contribution counts: code, docs, examples, answering questions, reporting bugs.

## Before you start

- **A bot is missing or its data is wrong?** That data lives in [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db). Fix it there and every AI Bot Guard user gets it.
- **Small fix (typo, docs, bug with a clear cause)?** Open a pull request directly.
- **New feature, adapter or option?** Open an issue or discussion first so we can agree on the design before you spend time on it.

Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Development setup

Requires Node.js 20.19 or newer.

```sh
git clone https://github.com/ai-bot-guard/ai-bot-guard.git
cd ai-bot-guard
npm install
npm test
```

| Command                 | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `npm test`              | Build, then run all tests                                       |
| `npm run test:coverage` | Tests with coverage thresholds (90% lines, 85% branches)        |
| `npm run lint`          | ESLint                                                          |
| `npm run format`        | Format everything with Prettier                                 |
| `npm run typecheck`     | TypeScript type check                                           |
| `npm run check:package` | Verify the published package (exports, types) with publint/attw |
| `npm run check`         | Everything CI runs                                              |

Try your change by hand with the CLI: `node dist/cli.js check "GPTBot/1.4" --path /blog`.

## Project layout

```
src/
  guard.ts        createGuard(): decision logic shared by every adapter
  rules.ts        option validation, path matching
  robots.ts       robots.txt generation
  ip.ts           client IP helpers
  rate-limit.ts   in-memory fixed-window limiter
  cli.ts          `ai-bot-guard` command (cli-run.ts holds the testable logic)
  adapters/
    node.ts       Express, Connect, node:http
    hono.ts       Hono
    fetch.ts      Next.js, Cloudflare Workers, Deno, Bun
test/             node:test suites, run against dist/
docs/             recipes and architecture
examples/         runnable examples
```

See [docs/architecture.md](./docs/architecture.md) for how a request flows through the guard.

## Writing an adapter

Adapters are thin. Turn the framework's request into `{ method, path, userAgent, ip }`, call `guard.handle()`, then either send `response` or continue (and expose `decision` to the app). [`src/adapters/hono.ts`](./src/adapters/hono.ts) is about 40 lines.

1. Don't add the framework as a dependency. Describe the parts of its types you use (see `HonoContextLike`).
2. Add the entry to `exports` in `package.json`.
3. Add integration tests in `test/adapters.test.js` using the real framework as a devDependency.
4. Add a README section and an example in `examples/`.

## Pull request checklist

- [ ] `npm run check` passes
- [ ] Tests cover the change (coverage thresholds are enforced)
- [ ] Public API changes are documented in the README
- [ ] A line is added under **Unreleased** in `CHANGELOG.md`

Keep pull requests focused: one change per PR is easiest to review. Commit messages in the imperative mood ("Add Fastify adapter") are preferred; [Conventional Commits](https://www.conventionalcommits.org) are welcome but not required.

## Principles

1. **Never hurt real visitors.** Changes to the decision logic need tests showing people are unaffected.
2. **Fail loudly at startup.** Invalid options throw with a clear message; they never silently let bots through.
3. **Zero runtime dependencies** apart from `ai-bots-db`.
4. **Secure defaults.** Changing what is blocked by default is a breaking change.

## Good first issues

Look for the [`good first issue`](https://github.com/ai-bot-guard/ai-bot-guard/labels/good%20first%20issue) label. Some ideas:

- Fastify adapter (`onRequest` hook)
- Nuxt / H3 adapter
- Astro middleware adapter
- SvelteKit `handle` hook adapter
- Koa adapter
- Example: Deno Deploy, Bun.serve

## Recognition

Every contributor is added to the README. Thank you! ❤️
