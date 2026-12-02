import { Hono } from 'hono';
import { aiBotGuard } from 'ai-bot-guard/hono';

const app = new Hono();

app.use('*', aiBotGuard({ block: ['training'], robotsTxt: true }));
app.get('/', (c) => c.text('Hello!'));

export default app;
