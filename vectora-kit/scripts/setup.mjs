// npm run setup:ai [-- --profile <name>] — links skills and generates agents for the same profile.
// Arguments are forwarded to both steps (an npm script chain would pass them only to the last command).
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { cliArgs } from './lib/entry.mjs';

const args = cliArgs();
for (const script of ['link-agent-skills.mjs', 'sync-agents.mjs']) {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, script), ...args], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
