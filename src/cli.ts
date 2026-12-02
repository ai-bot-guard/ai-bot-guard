#!/usr/bin/env node
import { run } from './cli-run.js';

try {
  process.exitCode = run(process.argv.slice(2));
} catch (err) {
  console.error(`ai-bot-guard: ${(err as Error).message.replace(/^ai-bot-guard: /, '')}`);
  process.exitCode = 1;
}
