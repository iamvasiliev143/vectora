// The project's copy of .github/workflows/ai-checks.yml, built from the framework template for the project's
// package manager: npm-only steps fail where devEngines.packageManager forbids npm, and project gates (lint,
// tests, types) need the project's dependencies installed. For an npm project without a lockfile or a Node
// version file the result is the template itself.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectPackageManager, LOCKFILES } from './package-manager.mjs';

// Actions that exist only in the generated copy, not in the template. Pinned to commit digests with the version
// in a comment; Renovate updates them through the custom manager in renovate.json, so keep this exact format.
const PNPM_SETUP = 'pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1';
const BUN_SETUP = 'oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0';

function hasPackageManagerField(dir) {
  try {
    return typeof JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).packageManager === 'string';
  } catch {
    return false;
  }
}

function installCommand(pm, dir) {
  if (pm === 'npm') return 'npm ci';
  if (pm === 'pnpm') return 'pnpm install --frozen-lockfile';
  if (pm === 'bun') return 'bun install --frozen-lockfile';
  return existsSync(join(dir, '.yarnrc.yml')) ? 'yarn install --immutable' : 'yarn install --frozen-lockfile';
}

export function ciWorkflow(dir, template) {
  const text = template.toString('utf8').replace(/\r\n/g, '\n');
  const at = text.indexOf('      - uses: actions/setup-node@');
  if (at === -1) throw new Error('ai-checks.yml template: setup-node step not found');
  // A digest pin keeps its "# vX.Y.Z" comment, so Renovate in the project still knows the version.
  const setupNode = text.slice(at).match(/actions\/setup-node@(\S+(?: # \S+)?)/)[1];
  const pm = detectPackageManager(dir);
  const locked = LOCKFILES.some(([file, owner]) => owner === pm && existsSync(join(dir, file)));
  const versionFile = ['.nvmrc', '.node-version'].find((f) => existsSync(join(dir, f)));

  const steps = [];
  if (pm === 'pnpm') {
    steps.push(`      - uses: ${PNPM_SETUP}`);
    if (!hasPackageManagerField(dir)) steps.push('        with:', '          version: latest');
  }
  if (pm === 'bun') steps.push(`      - uses: ${BUN_SETUP}`);
  steps.push(`      - uses: actions/setup-node@${setupNode}`, '        with:', versionFile ? `          node-version-file: ${versionFile}` : '          node-version: lts/*');
  if (locked && pm !== 'bun') steps.push(`          cache: ${pm}`);
  if (pm === 'yarn') {
    // Node 25+ no longer ships Corepack; install it outside the project so devEngines does not apply.
    steps.push('      - name: Enable Corepack', '        working-directory: ${{ runner.temp }}', '        run: npm install --global corepack && corepack enable');
  }
  if (locked) steps.push('      - name: Install dependencies', `        run: ${installCommand(pm, dir)}`);
  steps.push('      - name: Generate agents and skill links', `        run: ${pm} run setup:ai`, '      - name: Pre-merge quality gates', `        run: ${pm} run check`);
  return Buffer.from(`${text.slice(0, at)}${steps.join('\n')}\n`);
}
