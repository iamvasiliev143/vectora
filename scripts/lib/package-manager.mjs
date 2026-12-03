// The project's package manager: Vectora Kit scripts run through it, and hints name it, so a pnpm, Yarn or Bun
// project that forbids npm (devEngines.packageManager with onFail: error) keeps working.
// Order: package.json `packageManager` → `devEngines.packageManager` → lockfile → npm.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'];

export const LOCKFILES = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
];

const known = (name) => (PACKAGE_MANAGERS.includes(name) ? name : null);

/**
 * @param {string} dir
 * @returns {string | null} the package manager named in package.json, or null
 */
function fromPackageJson(dir) {
  const file = join(dir, 'package.json');
  if (!existsSync(file)) return null;
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
  if (typeof pkg.packageManager === 'string') {
    const name = known(pkg.packageManager.split('@')[0].trim());
    if (name) return name;
  }
  const dev = pkg.devEngines?.packageManager;
  for (const entry of Array.isArray(dev) ? dev : dev ? [dev] : []) {
    const name = known(entry?.name);
    if (name) return name;
  }
  return null;
}

export function detectPackageManager(dir) {
  return fromPackageJson(dir) ?? LOCKFILES.find(([file]) => existsSync(join(dir, file)))?.[1] ?? 'npm';
}

// `script -- args` in npm form → the form `pm` expects. npm strips `--`; pnpm, Yarn and Bun forward everything
// after the script name and would pass `--` to the script as an argument.
function scriptWithArgs(pm, command) {
  return pm === 'npm' ? command : command.replace(/^(\S+)\s+--(\s+|$)/, (_, script, rest) => (rest ? `${script} ` : script));
}

// Shell command that runs a package.json script quietly; `command` is a script name with optional npm-style
// arguments (`brain -- check`). Yarn Berry has no --silent for `run`.
export function runScriptCommand(pm, command) {
  const call = scriptWithArgs(pm, command);
  return pm === 'yarn' ? `yarn run ${call}` : `${pm} run --silent ${call}`;
}

// Human-facing form of a script call, e.g. `npm run org -- start "<task>"`, `pnpm run org start "<task>"`.
export function scriptHint(pm, script, args = '') {
  return `${pm} run ${scriptWithArgs(pm, args ? `${script} -- ${args}` : script)}`;
}

// Rewrites `npm run <script> [-- args]` code spans in canonical text (agents, preamble) for the project's
// package manager, so generated agent files give commands that run in a pnpm, Yarn or Bun project.
export function localizeCommands(text, pm) {
  if (pm === 'npm') return text;
  return text.replace(/`npm run ([^`\s]+)(?: -- ([^`]*))?`/g, (_, script, args) => `\`${scriptHint(pm, script, args ?? '')}\``);
}
