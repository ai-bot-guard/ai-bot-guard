// node examples/express.mjs, then:
//   curl -A "GPTBot/1.4" localhost:3000            -> 403 (training bot)
//   curl -A "OAI-SearchBot/1.4" localhost:3000     -> 200 (AI search is allowed)
//   curl localhost:3000/robots.txt                 -> generated rules
import express from 'express';
import { aiBotGuard } from 'ai-bot-guard/express';

const app = express();

app.use(
  aiBotGuard({
    block: ['training', 'data-provider'],
    paths: [{ path: '/api/*', block: ['all'] }],
    rateLimit: { max: 60 },
    robotsTxt: true,
    onBot: ({ bot, decision, request }) =>
      console.log(`${bot.name} (${bot.operator.name}) ${decision.action} [${decision.reason}] ${request.path}`),
  }),
);

app.get('/', (_req, res) => res.send('Hello, humans (and AI search)!'));
app.listen(3000, () => console.log('http://localhost:3000'));
