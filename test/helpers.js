import { getBot, ipRanges } from 'ai-bots-db';

/** A real user-agent string for a bot id, taken from the database. */
export function ua(id) {
  const bot = getBot(id);
  if (!bot?.userAgent) throw new Error(`no user-agent pattern for ${id}`);
  return bot.userAgent.examples[0] ?? `Mozilla/5.0 (compatible; ${bot.userAgent.pattern}/1.0)`;
}

/** An IPv4 address inside a bot's official published ranges. */
export function officialIP(id) {
  const prefix = ipRanges[id]?.prefixes.find((p) => !p.includes(':'));
  if (!prefix) throw new Error(`no IPv4 range for ${id}`);
  return prefix.split('/')[0];
}

export const BROWSER =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
/** A public IP that is in no AI bot's ranges (TEST-NET-3 is reserved, but not "internal"). */
export const OTHER_IP = '203.0.113.7';
