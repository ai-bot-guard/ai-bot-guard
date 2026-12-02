# Governance

## Roles

- **Users** use the library and give feedback. Thank you!
- **Contributors** have had a pull request merged. They are listed in the README.
- **Maintainers** review and merge pull requests, triage issues, and publish releases. Current maintainers are listed in [`.github/CODEOWNERS`](./.github/CODEOWNERS).

## Becoming a maintainer

Contributors who have made several quality contributions and helped others (reviews, answers, triage) may be invited by the existing maintainers. You can also ask.

## Decisions

- Day-to-day changes: one maintainer approval is enough.
- Breaking changes, new adapters, new runtime dependencies, or changes to defaults: open an issue or discussion first and wait at least 5 days for feedback. Maintainers aim for consensus; if none is reached, the lead maintainer decides.

## Principles

1. **Never hurt real visitors.** Any change that could block or slow down people is a bug.
2. **Secure defaults.** The default configuration should be safe to deploy as-is.
3. **Stay small.** Zero runtime dependencies apart from bot data; adapters don't pull in their frameworks.
4. **Data lives in ai-bots-db.** This project decides what to do with bots; it doesn't maintain the bot list.

## Releases

Semantic versioning. Releases are cut by maintainers by pushing a `vX.Y.Z` tag; CI publishes to npm with provenance and creates the GitHub release. See [RELEASING.md](./RELEASING.md).
