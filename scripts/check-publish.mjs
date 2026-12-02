// Stops `npm publish` while a dependency still points at a local folder (used during development).
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const local = Object.entries(pkg.dependencies ?? {}).filter(([, v]) => /^(file|link):/.test(v));
if (local.length) {
  console.error('Refusing to publish: these dependencies point at local folders:');
  for (const [name, v] of local) console.error(`  ${name}: ${v}`);
  console.error('Publish them first, then switch to a version range, e.g. "ai-bots-db": "^0.1.0".');
  process.exit(1);
}
