// Two layouts of the same framework (docs/framework/adr/0016-framework-folders-in-vectora-kit.md):
// - the framework source keeps its folders at the repository root (scripts/, templates/, docs/architecture.md …);
// - an installed project gets the folders Vectora Kit owns under vectora-kit/ (vectora-kit/scripts/, vectora-kit/docs/architecture.md …).
// The installer maps paths and rewrites references with installedPath and toInstalled; scripts find framework files
// in either layout with findRoot and kitPath.
import { existsSync } from 'node:fs';
import { basename, join, posix, resolve } from 'node:path';
import { KIT_DIR, MANIFEST_FILE } from './kit-files.mjs';

// Folders and framework documents that move under vectora-kit/ in a project.
export const KIT_FOLDERS = ['scripts', 'runtime', 'integrations', 'templates', 'workflows', 'playbooks', 'checklists', 'prompts', 'standards', 'evals'];
export const KIT_DOCS = ['agents.md', 'architecture.md', 'compatibility.md', 'concepts.md', 'getting-started.md', 'installation.md', 'roadmap.md', 'catalog', 'organization', 'framework'];
const MOVES = [...KIT_FOLDERS, ...KIT_DOCS.map((d) => `docs/${d}`)];

// Source path (posix, relative to the repository root) → path in an installed project.
export function installedPath(p) {
  for (const m of MOVES) if (p === m || p.startsWith(`${m}/`)) return `${KIT_DIR}/${p}`;
  return p;
}

// Repository root for a script in <root>/scripts, <root>/runtime or, installed, <root>/vectora-kit/scripts.
export function findRoot(scriptDir) {
  const up = resolve(scriptDir, '..');
  if (basename(up) === KIT_DIR && !existsSync(join(up, MANIFEST_FILE))) return resolve(up, '..');
  return up;
}

// True in an installed project: the framework folders are under vectora-kit/.
export const isInstalled = (root) => existsSync(join(root, KIT_DIR, 'scripts'));

// Path of a framework file in this repository, in its layout: kitPath(root, 'templates/adr.md').
export const kitPath = (root, p) => (isInstalled(root) ? installedPath(p) : p);

// ---------- rewriting a source file for an installed project ----------

const HEAD = `(?:${KIT_FOLDERS.join('|')}|docs/(?:${KIT_DOCS.map((d) => d.replace('.', '\\.')).join('|')}))`;
// A root-relative path to a moved folder: not preceded by a path or word character, so `.agents/skills/x/scripts/` stays.
const TOKEN = new RegExp(`(?<![\\w./@~-])(${HEAD})((?:/[\\w.*<>{}\\-]*)*)`, 'g');
// [text](target); the text is kept, unless it repeats the target, then it follows the target.
const LINK = /\[([^\]\n]*)\]\(([^)\s]+)\)/g;
const TEXT = /\.(md|json|ya?ml|toml)$/;
// Decision records keep their wording; only their links are adjusted.
const RECORDS = /^docs\/framework\/(adr|rfc)\//;

// Rewrites links and root-relative paths in a source file so that they hold in an installed project.
// isSourcePath(p): whether p (a file or folder of the framework source) exists — guards against rewriting
// words that only look like paths. Files that are not text, or are third-party (skip), are returned as is.
export function toInstalled(path, data, { isSourcePath, skip = () => false } = {}) {
  if (!TEXT.test(path) || skip(path)) return data;
  const src = data.toString('utf8');
  let out = path.endsWith('.md') ? rewriteLinks(path, src) : src;
  if (!RECORDS.test(path)) out = rewritePaths(out, isSourcePath);
  return out === src ? data : Buffer.from(out);
}

function rewriteLinks(path, text) {
  const from = posix.dirname(installedPath(path));
  return text.replace(LINK, (m, label, target) => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return m;
    const [file, ...anchor] = target.split('#');
    if (!file) return m;
    const abs = posix.normalize(posix.join(posix.dirname(path), file));
    if (abs.startsWith('..')) return m;
    let rel = posix.relative(from, installedPath(abs)) || '.';
    if (file.endsWith('/') && !rel.endsWith('/')) rel += '/';
    const next = [rel, ...anchor].join('#');
    const shown = label === target ? next : label === file ? rel : label;
    return `[${shown}](${next})`;
  });
}

export function rewritePaths(text, isSourcePath = () => true) {
  return text.replace(TOKEN, (m, head, rest) => {
    const trail = rest.match(/\.+$/)?.[0] ?? ''; // the full stop after a path at the end of a sentence
    const tail = rest.slice(0, rest.length - trail.length);
    const concrete = `${head}${tail}`.replace(/[*<{].*$/, '').replace(/\/+$/, '');
    if (!`${head}${tail}`.includes('/') || !isSourcePath(concrete)) return m;
    return `${KIT_DIR}/${head}${tail}${trail}`;
  });
}
