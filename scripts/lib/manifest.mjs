// Installation manifest (vectora-kit/manifest.json): classifies repository paths as managed, seed, block or excluded.
// Used by the installer (bin/vectora-kit.mjs) and by check:framework (framework files must be self-contained).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { MANIFEST_FILE } from './kit-files.mjs';
import { join, relative, sep } from 'node:path';

export function globToRegExp(pattern) {
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (pattern.startsWith('**/', i)) {
      re += '(?:.*/)?';
      i += 2;
    } else if (pattern.startsWith('**', i)) {
      re += '.*';
      i += 1;
    } else if (c === '*') re += '[^/]*';
    else re += /[.+^${}()|[\]\\?]/.test(c) ? `\\${c}` : c;
  }
  return new RegExp(`^${re}$`);
}

export function loadManifest(root) {
  const file = join(root, MANIFEST_FILE);
  if (!existsSync(file)) return null;
  const m = JSON.parse(readFileSync(file, 'utf8'));
  const compile = (list) => list.map((g) => [g, globToRegExp(g)]);
  return { ...m, re: { managed: compile(m.managed), seed: compile(m.seed), exclude: compile(m.exclude ?? []) } };
}

// Class of a repository path (posix): exclude wins, then block, managed, seed; otherwise 'project'.
export function classify(manifest, path) {
  const hit = (list) => list.some(([, re]) => re.test(path));
  if (hit(manifest.re.exclude)) return 'exclude';
  if (path in (manifest.blocks ?? {})) return 'block';
  if (hit(manifest.re.managed)) return 'managed';
  if (hit(manifest.re.seed)) return 'seed';
  return 'project';
}

const SKIP = new Set(['.git', 'node_modules', '.runs', '.aios']); // .aios: pre-3.0 install state

// All files of the framework source by class: { managed: [...], seed: [...] } (posix paths).
export function frameworkFiles(root, manifest) {
  const out = { managed: [], seed: [] };
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() || statSync(full).isFile()) {
        const p = relative(root, full).split(sep).join('/');
        const cls = classify(manifest, p);
        if (cls === 'managed' || cls === 'seed') out[cls].push(p);
      }
    }
  };
  walk(root);
  out.managed.sort();
  out.seed.sort();
  return out;
}
