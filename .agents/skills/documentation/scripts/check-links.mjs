#!/usr/bin/env node
// Checks the repository's Markdown documentation without external dependencies.
//
// What it checks:
//   1. Relative links point to an existing file or directory.
//   2. The anchor (#...) exists in the target .md (GitHub-style slugs, non-Latin letters are kept).
//   3. The link stays inside the repository and is not an absolute path.
//   4. Every docs/**/*.md (except docs/README.md) is linked from at least one other document.
//   5. ADR numbers in docs/adr/ are unique and consecutive starting at 0001.
// Links inside code blocks (``` and ~~~) and inside `inline code` are not checked.
// External links (http:, https:, mailto:, etc.) are not checked.
//
// Usage: npm run check:docs (from the repository root). Exit code 1 — problems found.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve, dirname, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
// The script lives in <repo>/.agents/skills/documentation/scripts/
const ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..');
const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.claude',
  '.codex',
  'dist',
  'build',
  '.git',
  'coverage',
  '.idea',
  '.vscode',
]);

// Third-party skills (pinned in skills-lock.json or shipped in .agents/vendor-skills.lock.json) are kept exactly as
// their source ships them (links to sibling skills that were not taken in included), so their folders are not checked.
function lockedSkillDirs() {
  const ids = [];
  for (const lockFile of [join(ROOT, 'skills-lock.json'), join(ROOT, '.agents', 'vendor-skills.lock.json')]) {
    if (existsSync(lockFile)) ids.push(...Object.keys(JSON.parse(readFileSync(lockFile, 'utf8')).skills ?? {}));
  }
  return new Set(ids.map((id) => resolve(ROOT, '.agents', 'skills', id)));
}
const LOCKED_SKILL_DIRS = lockedSkillDirs();

const problems = [];
const report = (file, line, message) => problems.push({ file, line, message });

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const full = join(dir, entry.name);
      if (!EXCLUDED_DIRS.has(entry.name) && !LOCKED_SKILL_DIRS.has(resolve(full))) walk(full, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

const toRepoPath = (abs) => relative(ROOT, abs).split(sep).join('/');

// File lines outside code blocks, with inline code blanked out.
function contentLines(text) {
  const lines = text.split(/\r?\n/);
  const result = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const m = raw.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (m) {
      const marker = m[1];
      if (fence === null) {
        fence = marker;
        continue;
      }
      if (marker[0] === fence[0] && marker.length >= fence.length && raw.trim() === marker) {
        fence = null;
        continue;
      }
    }
    if (fence !== null) continue;
    result.push({ n: i + 1, text: stripInlineCode(raw) });
  }
  return result;
}

function stripInlineCode(line) {
  return line.replace(/(`+)(?:(?!\1).)+?\1/g, (s) => ' '.repeat(s.length));
}

// Heading slug as on GitHub: lowercase, drop everything except letters, digits, connector
// punctuation, spaces and hyphens, replace spaces with hyphens. Duplicates get -1, -2...
function slugify(heading) {
  const text = heading
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`/g, '')
    .trim()
    .toLowerCase();
  return text.replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');
}

const anchorCache = new Map();
function anchorsOf(absFile) {
  if (anchorCache.has(absFile)) return anchorCache.get(absFile);
  const anchors = new Set();
  const counts = new Map();
  const text = readFileSync(absFile, 'utf8');
  const lines = text.split(/\r?\n/);
  let fence = null;
  for (const line of lines) {
    const m = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (m) {
      if (fence === null) fence = m[1];
      else if (m[1][0] === fence[0] && line.trim() === m[1]) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const h = line.match(/^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/);
    if (h) {
      const base = slugify(h[1]);
      const n = counts.get(base) ?? 0;
      counts.set(base, n + 1);
      anchors.add(n === 0 ? base : `${base}-${n}`);
    }
    for (const a of line.matchAll(/<a\s+[^>]*(?:id|name)\s*=\s*["']([^"']+)["']/gi)) anchors.add(a[1]);
  }
  anchorCache.set(absFile, anchors);
  return anchors;
}

// Extracts link targets: [text](target "title"), ![alt](target), [id]: target.
function linkTargets(line) {
  const targets = [];
  const inline = /!?\[(?:[^\]\\]|\\.)*\]\(\s*(<[^>]*>|[^\s)]+(?:\([^\s)]*\)[^\s)]*)*)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
  for (const m of line.matchAll(inline)) targets.push(m[1]);
  const ref = line.match(/^\s{0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/);
  if (ref) targets.push(ref[1]);
  return targets.map((t) => (t.startsWith('<') && t.endsWith('>') ? t.slice(1, -1) : t));
}

const files = walk(ROOT);
const docFiles = files.filter((f) => toRepoPath(f).startsWith('docs/'));
const linkedFrom = new Map(); // repo path -> set of source repo paths

for (const file of files) {
  const src = toRepoPath(file);
  const text = readFileSync(file, 'utf8');
  for (const { n, text: line } of contentLines(text)) {
    for (const target of linkTargets(line)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) && !/^[a-z]:[\\/]/i.test(target)) continue; // external scheme
      if (target.startsWith('//')) {
        report(src, n, `external link without a scheme: ${target}`);
        continue;
      }
      if (target.startsWith('/') || /^[a-z]:[\\/]/i.test(target) || target.startsWith('\\')) {
        report(src, n, `absolute path instead of a relative link: ${target}`);
        continue;
      }
      const hashIdx = target.indexOf('#');
      const rawPath = hashIdx === -1 ? target : target.slice(0, hashIdx);
      const rawAnchor = hashIdx === -1 ? null : target.slice(hashIdx + 1);
      let pathPart;
      let anchor;
      try {
        pathPart = decodeURIComponent(rawPath.split('?')[0]);
        anchor = rawAnchor === null ? null : decodeURIComponent(rawAnchor);
      } catch {
        report(src, n, `invalid link encoding: ${target}`);
        continue;
      }
      const absTarget = pathPart === '' ? file : resolve(dirname(file), pathPart);
      const rel = relative(ROOT, absTarget);
      if (rel.startsWith('..') || resolve(ROOT, rel) !== absTarget) {
        report(src, n, `link points outside the repository: ${target}`);
        continue;
      }
      if (!existsSync(absTarget)) {
        report(src, n, `file not found: ${target}`);
        continue;
      }
      const isFile = statSync(absTarget).isFile();
      const targetRepo = toRepoPath(absTarget);
      if (isFile && absTarget !== file) {
        if (!linkedFrom.has(targetRepo)) linkedFrom.set(targetRepo, new Set());
        linkedFrom.get(targetRepo).add(src);
      }
      if (anchor !== null && anchor !== '' && isFile && extname(absTarget).toLowerCase() === '.md') {
        if (!anchorsOf(absTarget).has(anchor) && !anchorsOf(absTarget).has(anchor.toLowerCase())) {
          report(src, n, `anchor not found: ${target}`);
        }
      }
    }
  }
}

// Documents outside the table of contents: no incoming link from any other file.
for (const doc of docFiles) {
  const p = toRepoPath(doc);
  if (p === 'docs/README.md') continue;
  if (!linkedFrom.has(p)) report(p, 0, 'no incoming links: add the document to the table of contents or to its parent document');
}

// ADR numbers: unique and consecutive.
const adrDir = join(ROOT, 'docs', 'adr');
if (existsSync(adrDir)) {
  const nums = readdirSync(adrDir)
    .map((name) => name.match(/^(\d{4})-.+\.md$/))
    .filter(Boolean)
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b);
  const seen = new Set();
  nums.forEach((num, i) => {
    if (seen.has(num)) report('docs/adr', 0, `ADR number ${String(num).padStart(4, '0')} is duplicated`);
    seen.add(num);
    if (i === 0 && num !== 1) report('docs/adr', 0, `ADR numbering does not start at 0001`);
    if (i > 0 && num !== nums[i - 1] && num !== nums[i - 1] + 1) {
      report('docs/adr', 0, `gap in ADR numbering between ${String(nums[i - 1]).padStart(4, '0')} and ${String(num).padStart(4, '0')}`);
    }
  });
}

const scanned = files.length;
if (problems.length === 0) {
  console.log(`check:docs — files checked: ${scanned}, problems: 0`);
  process.exit(0);
}
for (const p of problems) console.log(`${p.file}${p.line ? `:${p.line}` : ''} — ${p.message}`);
console.log(`\ncheck:docs — files checked: ${scanned}, problems: ${problems.length}`);
process.exit(1);
