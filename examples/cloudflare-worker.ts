// Cloudflare Worker in front of your origin.
import { createFetchGuard } from 'ai-bot-guard/fetch';

const guard = createFetchGuard({
  block: ['training', 'data-provider'],
  getIp: (req) => req.headers.get('cf-connecting-ip'), // set by Cloudflare, can't be forged
});

export default {
  async fetch(request: Request): Promise<Response> {
    return guard(request) ?? fetch(request);
  },
};
