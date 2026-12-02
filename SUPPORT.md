# Getting help

| You want to…                       | Go to                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Ask how to do something            | [GitHub Discussions → Q&A](https://github.com/ai-bot-guard/ai-bot-guard/discussions/categories/q-a)                      |
| Share an idea                      | [GitHub Discussions → Ideas](https://github.com/ai-bot-guard/ai-bot-guard/discussions/categories/ideas)                  |
| Report a bug                       | [Open an issue](https://github.com/ai-bot-guard/ai-bot-guard/issues/new/choose)                                          |
| Report a security problem          | [Private report](https://github.com/ai-bot-guard/ai-bot-guard/security/advisories/new), see [SECURITY.md](./SECURITY.md) |
| Add or fix a bot (user-agent, IPs) | [ai-bots-db](https://github.com/ai-bots-db/ai-bots-db), where the bot data lives                                         |

Before asking, check the [README](./README.md), the [recipes](./docs/recipes.md) and the [FAQ](./README.md#faq).

When reporting a problem, include your framework and runtime versions, your `aiBotGuard()` options, and the user-agent, path and IP of the request. Try `npx ai-bot-guard check "<user-agent>" --ip <ip> --path <path>` first: it shows exactly how a request is decided.

This is a volunteer-run project. Maintainers answer as time allows. [Sponsoring](https://github.com/sponsors/ckgiri) helps keep it that way.
