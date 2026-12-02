# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-02

First stable release. The public API (options, adapters, `Decision`, CLI) now follows semantic versioning: breaking changes only in major versions.

### Changed

- Bot data from `ai-bots-db` 1.x: 175 AI bots from 95 companies.
- README: clearer intro, ways to get involved, sponsor tiers and a "Protected by AI Bot Guard" badge.

## [0.1.0] - 2026-12-02

### Added

- `createGuard()`: framework-neutral decision engine with rules by purpose (`block`), per-bot overrides (`bots`) and per-path rules (`paths`).
- Spoofed-bot detection using official IP ranges from `ai-bots-db`. Private, loopback and proxy addresses are never used, so real bots behind a proxy aren't blocked.
- In-memory rate limiting per bot (`rateLimit`), answering with 429 and `Retry-After`.
- robots.txt generated from the same rules (`robotsTxt`), with `Allow`/`Disallow` lines mirroring path rules.
- Monitor mode (`monitor`) and `onBot` hook.
- Adapters: `ai-bot-guard/express` (also Connect and `node:http`), `ai-bot-guard/hono`, `ai-bot-guard/fetch` (Next.js, Cloudflare Workers, Deno, Bun).
- The decision is available to apps as `req.aiBot` (Express) and `c.get('aiBot')` (Hono).
- `ai-bot-guard` CLI with `check`, `robots` and `bots` commands.
- Option validation: unknown purposes, bot ids and invalid values throw at startup.

[Unreleased]: https://github.com/ai-bot-guard/ai-bot-guard/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/ai-bot-guard/ai-bot-guard/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/ai-bot-guard/ai-bot-guard/releases/tag/v0.1.0
