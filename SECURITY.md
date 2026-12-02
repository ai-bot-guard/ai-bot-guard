# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.x     | ✅        |
| 0.x     | ❌        |

Security fixes go into the latest 1.x release. Please upgrade to it before reporting.

## Reporting a vulnerability

**Please do not open a public issue.** Report privately through [GitHub private vulnerability reporting](https://github.com/ai-bot-guard/ai-bot-guard/security/advisories/new).

Include what you found, how to reproduce it, and the impact you expect. You can expect:

- an acknowledgement within **3 working days**,
- an assessment within **7 days**,
- a fix and advisory as soon as possible after that, crediting you unless you prefer otherwise.

## What counts as a vulnerability

- A request that should be blocked under the documented rules but gets through (for example via path encoding, header tricks or IP parsing).
- Legitimate visitors being blocked or slowed down.
- A crash or hang caused by a crafted request (user-agent, path, IP header).
- Anything that lets a request make the middleware run attacker-controlled code.

## Known limitations (not vulnerabilities)

These are documented trade-offs. Please read them before deploying:

- **User-agents can be faked.** A scraper that pretends to be a normal browser is not an "AI bot" to this library. AI Bot Guard controls bots that identify themselves, and catches bots that pretend to be a _known_ AI bot from the wrong IP.
- **IP headers can be forged** unless a proxy you control sets them. The Hono and fetch adapters read `cf-connecting-ip`, `x-real-ip` and `x-forwarded-for` by default; set `getIp` if requests can reach your app directly.
- **Bots without published IP ranges can't be verified** (`decision.verified === null`).
- **Rate limits are per process** and reset on restart.
