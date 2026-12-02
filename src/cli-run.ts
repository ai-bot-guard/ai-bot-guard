import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { PURPOSES, bots } from 'ai-bots-db';
import { createGuard } from './guard.js';
import type { BotRule, Decision, GuardOptions, Purpose, PurposeList } from './types.js';

const HELP = `ai-bot-guard: test AI bot rules from the command line

Usage
  ai-bot-guard check <user-agent> [--ip <ip>] [--path <path>] [rule options] [--json]
  ai-bot-guard robots [rule options]
  ai-bot-guard bots [--purpose <purpose>] [--json]

Rule options
  --block <purposes>     Comma-separated purposes to block (default: training,data-provider)
                         Purposes: all, ${PURPOSES.join(', ')}
  --allow-bot <id>       Always allow a bot (repeatable)
  --block-bot <id>       Always block a bot (repeatable)

Other
  -h, --help             Show this help
  -v, --version          Show the version

Examples
  ai-bot-guard check "Mozilla/5.0 (compatible; GPTBot/1.4)"
  ai-bot-guard check "OAI-SearchBot/1.4" --ip 203.0.113.7
  ai-bot-guard robots --block all --allow-bot oai-searchbot > robots.txt
  ai-bot-guard bots --purpose search
`;

function version(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
  return pkg.version;
}

function list(value: string | undefined): PurposeList | undefined {
  return value === undefined
    ? undefined
    : (value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean) as PurposeList);
}

function ruleOptions(values: Record<string, unknown>): GuardOptions {
  const botRules: Record<string, BotRule> = {};
  for (const id of (values['allow-bot'] as string[] | undefined) ?? []) botRules[id] = 'allow';
  for (const id of (values['block-bot'] as string[] | undefined) ?? []) botRules[id] = 'block';
  return { block: list(values.block as string | undefined), bots: botRules };
}

const LABEL: Record<Decision['action'], string> = { allow: 'ALLOW', block: 'BLOCK', 'rate-limit': 'RATE-LIMIT' };

function printDecision(d: Decision): void {
  if (!d.bot) {
    console.log('ALLOW  not an AI bot');
    return;
  }
  const verified =
    d.verified === true
      ? 'verified (official IP)'
      : d.verified === false
        ? 'NOT verified (spoofed)'
        : 'unverified (no IP or no published ranges)';
  console.log(`${LABEL[d.action].padEnd(6)} ${d.bot.name} by ${d.bot.operator.name}`);
  console.log(`  purpose:  ${d.bot.purpose}`);
  console.log(`  reason:   ${d.reason}`);
  console.log(`  identity: ${verified}`);
  if (d.bot.docsUrl) console.log(`  docs:     ${d.bot.docsUrl}`);
}

export function run(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ip: { type: 'string' },
      path: { type: 'string' },
      block: { type: 'string' },
      'allow-bot': { type: 'string', multiple: true },
      'block-bot': { type: 'string', multiple: true },
      purpose: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });

  if (values.version) {
    console.log(version());
    return 0;
  }
  const [command, ...rest] = positionals;
  if (values.help || !command) {
    console.log(HELP);
    return values.help ? 0 : 1;
  }

  switch (command) {
    case 'check': {
      const userAgent = rest.join(' ');
      if (!userAgent) throw new Error('check needs a user-agent, e.g. ai-bot-guard check "GPTBot/1.4"');
      const decision = createGuard(ruleOptions(values)).decide({ userAgent, ip: values.ip, path: values.path });
      if (values.json) console.log(JSON.stringify(decision, null, 2));
      else printDecision(decision);
      return decision.action === 'allow' ? 0 : 2;
    }
    case 'robots':
      process.stdout.write(createGuard(ruleOptions(values)).robotsTxt());
      return 0;
    case 'bots': {
      const purpose = values.purpose as Purpose | undefined;
      const selected = bots.filter((b) => b.status === 'active' && (!purpose || b.purpose === purpose));
      if (values.json) console.log(JSON.stringify(selected, null, 2));
      else for (const b of selected) console.log(`${b.id.padEnd(32)} ${b.purpose.padEnd(14)} ${b.operator.name}`);
      return 0;
    }
    default:
      throw new Error(`unknown command "${command}". Run ai-bot-guard --help`);
  }
}
