import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { run } from '../dist/cli-run.js';
import { OTHER_IP, ua } from './helpers.js';

const CLI = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

/** Run the CLI in-process and capture stdout. */
function capture(args) {
  const out = [];
  const log = console.log;
  const write = process.stdout.write;
  console.log = (...a) => out.push(a.join(' ') + '\n');
  process.stdout.write = (chunk) => (out.push(String(chunk)), true);
  try {
    const code = run(args);
    return { code, stdout: out.join('') };
  } finally {
    console.log = log;
    process.stdout.write = write;
  }
}

describe('cli', () => {
  it('check: blocks a training bot with exit code 2', () => {
    const { code, stdout } = capture(['check', ua('gptbot')]);
    assert.equal(code, 2);
    assert.match(stdout, /^BLOCK {2}GPTBot by OpenAI/);
    assert.match(stdout, /reason: {3}purpose/);
  });

  it('check: allows people and search bots with exit code 0', () => {
    assert.equal(capture(['check', 'Mozilla/5.0 Firefox/130']).code, 0);
    assert.equal(capture(['check', ua('oai-searchbot')]).code, 0);
  });

  it('check: joins an unquoted user-agent and applies --ip and --block', () => {
    const spoofed = capture(['check', 'OAI-SearchBot/1.4', '--ip', OTHER_IP, '--json']);
    assert.equal(JSON.parse(spoofed.stdout).reason, 'spoofed');
    const all = capture(['check', 'compatible;', 'OAI-SearchBot/1.4', '--block', 'all', '--json']);
    assert.equal(JSON.parse(all.stdout).reason, 'purpose');
  });

  it('check: --allow-bot and --block-bot override purposes', () => {
    assert.equal(capture(['check', ua('gptbot'), '--allow-bot', 'gptbot']).code, 0);
    assert.equal(capture(['check', ua('oai-searchbot'), '--block-bot', 'oai-searchbot']).code, 2);
  });

  it('robots: prints rules', () => {
    const { stdout } = capture(['robots', '--block', 'all', '--allow-bot', 'oai-searchbot']);
    assert.match(stdout, /User-agent: GPTBot/);
    assert.doesNotMatch(stdout, /User-agent: OAI-SearchBot/);
  });

  it('bots: lists and filters', () => {
    const { stdout } = capture(['bots', '--purpose', 'search']);
    assert.match(stdout, /oai-searchbot/);
    assert.doesNotMatch(stdout, /gptbot /);
  });

  it('help and version', () => {
    assert.match(capture(['--help']).stdout, /Usage/);
    assert.equal(capture([]).code, 1);
    assert.match(capture(['--version']).stdout, /^\d+\.\d+\.\d+/);
  });

  it('rejects bad input with a clear error', () => {
    assert.throws(() => run(['frobnicate']), /unknown command/);
    assert.throws(() => run(['check']), /needs a user-agent/);
    assert.throws(() => run(['check', 'x', '--block', 'trainng']), /unknown purpose/);
  });
});

describe('cli executable', () => {
  it('exits 2 for blocked bots and prints errors to stderr', () => {
    const blocked = spawnSync(process.execPath, [CLI, 'check', ua('claudebot')], { encoding: 'utf8' });
    assert.equal(blocked.status, 2);
    assert.match(blocked.stdout, /BLOCK/);

    const bad = spawnSync(process.execPath, [CLI, 'nope'], { encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /^ai-bot-guard: unknown command "nope"/);
  });
});
