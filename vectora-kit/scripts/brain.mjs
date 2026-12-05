// Project Brain CLI: one search entry point over the project's knowledge, plus entry scaffolding and validation.
// Indexes typed entries in project-brain/ and the canonical documents listed in project-brain/brain.config.json
// (ADRs, RFCs, glossary, standards, policies, workflows, playbooks, skills, agents), plus externalSources for
// cross-repository knowledge. Ranking: BM25 over title (x3), tags (x2) and body; superseded/archived entries rank lower.
//
// Usage:
//   npm run brain -- query "<text>" [--type <type>] [--limit 8] [--json]
//   npm run brain -- new <type> "<title>" [--owner <agent>] [--tags a,b]
//   npm run brain -- check [--strict]      validate entries; --strict fails on entries past review_by
//   npm run brain -- stats
import { findRoot, kitPath } from './lib/layout.mjs';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseFrontmatter } from './lib/org.mjs';
import { cliArgs, isMain } from './lib/entry.mjs';
import { detectPackageManager, scriptHint } from './lib/package-manager.mjs';

export function brainRoot(root) {
  return join(root, 'project-brain');
}

export function loadBrainConfig(root) {
  return JSON.parse(readFileSync(join(brainRoot(root), 'brain.config.json'), 'utf8'));
}

const toPosix = (p) => p.split(sep).join('/');

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (e.name.endsWith('.md')) out.push(full);
  }
  return out;
}

// Minimal glob: `*` matches within a path segment, `**/` matches any number of directories.
function globToRegExp(pattern) {
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (pattern.startsWith('**/', i)) {
      re += '(?:.*/)?';
      i += 2;
    } else if (c === '*') re += '[^/]*';
    else re += /[.+^${}()|[\]\\?]/.test(c) ? `\\${c}` : c;
  }
  return new RegExp(`^${re}$`);
}

function globFiles(root, pattern) {
  const segments = pattern.split('/');
  const firstWild = segments.findIndex((s) => s.includes('*'));
  if (firstWild === -1) return existsSync(join(root, pattern)) ? [join(root, pattern)] : [];
  const re = globToRegExp(pattern);
  return walk(join(root, ...segments.slice(0, firstWild))).filter((f) => re.test(toPosix(relative(root, f))));
}

export function loadEntries(root) {
  const config = loadBrainConfig(root);
  const docs = [];
  const seen = new Set();
  const add = (doc) => {
    if (seen.has(doc.path)) return;
    seen.add(doc.path);
    docs.push(doc);
  };
  const brainFiles = walk(brainRoot(root)).filter((f) => !f.endsWith('README.md'));
  for (const f of brainFiles) {
    const text = readFileSync(f, 'utf8');
    const parsed = parseFrontmatter(text);
    const meta = parsed?.meta ?? {};
    add({
      path: toPosix(relative(root, f)),
      type: meta.type ?? 'unknown',
      title: meta.title ?? '',
      status: meta.status ?? 'active',
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      meta,
      body: parsed?.body ?? text,
      brain: true,
    });
  }
  for (const { glob, type } of config.sources ?? []) {
    for (const f of globFiles(root, glob)) {
      if (toPosix(relative(root, f)) === 'docs/README.md') continue;
      const text = readFileSync(f, 'utf8');
      const parsed = parseFrontmatter(text);
      const body = parsed?.body ?? text;
      const title = body.match(/^#\s+(.+)$/m)?.[1] ?? parsed?.meta?.name ?? '';
      const status = /^Status:\s*(superseded|deprecated)/im.test(body) ? 'superseded' : 'active';
      add({ path: toPosix(relative(root, f)), type, title, status, tags: [], meta: parsed?.meta ?? {}, body, brain: false });
    }
  }
  for (const ext of config.externalSources ?? []) {
    const dir = resolve(root, ext.path ?? ext);
    for (const f of walk(dir).filter((x) => !x.endsWith('README.md'))) {
      const parsed = parseFrontmatter(readFileSync(f, 'utf8'));
      const meta = parsed?.meta ?? {};
      add({ path: `${ext.name ?? toPosix(ext.path ?? ext)}:${toPosix(relative(dir, f))}`, type: meta.type ?? 'external', title: meta.title ?? '', status: meta.status ?? 'active', tags: Array.isArray(meta.tags) ? meta.tags : [], meta, body: parsed?.body ?? '', brain: true, external: true });
    }
  }
  return docs;
}

const STOP = new Set('a an and are as at be by for from how in is it of on or that the this to was what when where which who why with do we our'.split(' '));
export function tokenize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '') // drop combining marks instead of splitting on them: й → и, é → e
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export function search(docs, query, { type = null, limit = 8 } = {}) {
  const pool = docs.filter((d) => !type || d.type === type);
  const fields = pool.map((d) => [...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.tags.join(' ')), ...tokenize(d.tags.join(' ')), ...tokenize(d.body)]);
  const N = fields.length || 1;
  const avg = fields.reduce((s, f) => s + f.length, 0) / N || 1;
  const df = new Map();
  for (const f of fields) for (const t of new Set(f)) df.set(t, (df.get(t) ?? 0) + 1);
  const q = [...new Set(tokenize(query))];
  const k1 = 1.2;
  const b = 0.75;
  const results = [];
  pool.forEach((d, i) => {
    const tf = new Map();
    for (const t of fields[i]) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (N - df.get(t) + 0.5) / (df.get(t) + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * fields[i].length) / avg));
    }
    if (score <= 0) return;
    if (d.status === 'superseded' || d.status === 'archived') score *= 0.5;
    if (d.brain) score *= 1.1;
    results.push({ score: Math.round(score * 100) / 100, path: d.path, type: d.type, status: d.status, title: d.title, snippet: snippet(d.body, q) });
  });
  return results.sort((a, b2) => b2.score - a.score).slice(0, limit);
}

function snippet(body, q) {
  const lines = body.split('\n').filter((l) => l.trim() && !l.startsWith('|---') && !l.startsWith('```'));
  let best = '';
  let bestHits = 0;
  for (const l of lines) {
    const toks = new Set(tokenize(l));
    const hits = q.filter((t) => toks.has(t)).length;
    if (hits > bestHits) {
      best = l;
      bestHits = hits;
    }
  }
  const s = best.trim().replace(/\s+/g, ' ');
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function checkEntries(root, { strict = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  const config = loadBrainConfig(root);
  const errors = [];
  const stale = [];
  const entries = loadEntries(root).filter((d) => d.brain && !d.external);
  const paths = new Set(entries.map((e) => e.path));
  for (const e of entries) {
    const m = e.meta;
    const where = e.path;
    if (!m.type) {
      errors.push(`${where}: missing frontmatter type`);
      continue;
    }
    const t = config.types[m.type];
    if (!t) errors.push(`${where}: unknown type "${m.type}"`);
    else if (!where.startsWith(`project-brain/${t.folder}/`)) errors.push(`${where}: type "${m.type}" belongs in project-brain/${t.folder}/`);
    if (!m.title) errors.push(`${where}: missing title`);
    if (!config.statuses.includes(m.status)) errors.push(`${where}: status must be one of ${config.statuses.join(', ')}`);
    if (!DATE.test(String(m.date ?? ''))) errors.push(`${where}: date must be YYYY-MM-DD`);
    if (!m.owner) errors.push(`${where}: missing owner`);
    if (!Array.isArray(m.tags) || m.tags.length === 0) errors.push(`${where}: at least one tag is required`);
    if (m.review_by && !DATE.test(String(m.review_by))) errors.push(`${where}: review_by must be YYYY-MM-DD`);
    if (m.status === 'superseded' && !m.superseded_by) errors.push(`${where}: superseded entries need superseded_by`);
    if (m.superseded_by && !paths.has(`project-brain/${m.superseded_by}`) && !existsSync(join(root, m.superseded_by))) {
      errors.push(`${where}: superseded_by "${m.superseded_by}" not found`);
    }
    if (t) for (const s of t.sections) if (!new RegExp(`^## ${s}\\s*$`, 'm').test(e.body)) errors.push(`${where}: missing section "## ${s}"`);
    if (m.status === 'active' && m.review_by && String(m.review_by) < today) stale.push(`${where}: review_by ${m.review_by} has passed`);
  }
  if (strict) errors.push(...stale);
  return { entries: entries.length, errors, stale };
}

export function newEntry(root, type, title, { owner = 'context-engineer', tags = [], today = new Date().toISOString().slice(0, 10) } = {}) {
  const config = loadBrainConfig(root);
  const t = config.types[type];
  if (!t) throw new Error(`unknown type "${type}". Known: ${Object.keys(config.types).join(', ')}`);
  const slug = tokenize(title).join('-').slice(0, 60) || 'entry';
  const file = join(brainRoot(root), t.folder, `${today}-${slug}.md`);
  if (existsSync(file)) throw new Error(`already exists: ${toPosix(relative(root, file))}`);
  const review = new Date(Date.parse(today) + 182 * 864e5).toISOString().slice(0, 10);
  const body = [
    '---',
    `type: ${type}`,
    `title: ${title}`,
    'status: draft',
    `date: ${today}`,
    `owner: ${owner}`,
    `tags: [${(tags.length ? tags : [type]).join(', ')}]`,
    `review_by: ${review}`,
    '---',
    '',
    `# ${title}`,
    '',
    ...t.sections.flatMap((s) => [`## ${s}`, '', s === 'Sources' ? '- <links to ADRs, PRs, reports, incidents>' : '<fill in>', '']),
  ].join('\n');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
  return toPosix(relative(root, file));
}

function main(argv) {
  const root = findRoot(import.meta.dirname);
  const usage = (args) => `Usage: ${scriptHint(detectPackageManager(root), 'brain', args)}`;
  const [cmd, ...rest] = argv;
  const opt = (k) => {
    const i = argv.indexOf(k);
    return i === -1 ? null : argv[i + 1];
  };
  if (cmd === 'query') {
    const text = rest.filter((a, i) => !a.startsWith('--') && !(rest[i - 1] ?? '').startsWith('--')).join(' ');
    if (!text) {
      console.error(usage('query "<text>" [--type <type>] [--limit 8] [--json]'));
      return 1;
    }
    const results = search(loadEntries(root), text, { type: opt('--type'), limit: Number(opt('--limit') ?? 8) });
    if (argv.includes('--json')) console.log(JSON.stringify(results, null, 2));
    else if (!results.length) console.log('No matches. Project Brain has nothing on this yet — say so in your plan.');
    else for (const r of results) console.log(`${r.score.toFixed(2).padStart(6)}  [${r.type}${r.status !== 'active' ? `, ${r.status}` : ''}] ${r.path} — ${r.title}\n        ${r.snippet}`);
    return 0;
  }
  if (cmd === 'new') {
    const [type, title] = rest;
    if (!type || !title) {
      console.error(usage('new <type> "<title>" [--owner <agent>] [--tags a,b]'));
      return 1;
    }
    const path = newEntry(root, type, title, { owner: opt('--owner') ?? 'context-engineer', tags: (opt('--tags') ?? '').split(',').filter(Boolean) });
    console.log(`brain: created ${path} (status: draft)`);
    return 0;
  }
  if (cmd === 'check') {
    const { entries, errors, stale } = checkEntries(root, { strict: argv.includes('--strict') });
    for (const e of errors) console.error(`brain: ${e}`);
    if (!argv.includes('--strict')) for (const s of stale) console.warn(`brain: warning: ${s}`);
    if (errors.length) return 1;
    console.log(`brain:check — entries: ${entries}, problems: 0, stale: ${stale.length}`);
    return 0;
  }
  if (cmd === 'stats') {
    const docs = loadEntries(root);
    const count = {};
    for (const d of docs) count[d.type] = (count[d.type] ?? 0) + 1;
    for (const [t, n] of Object.entries(count).sort()) console.log(`${t.padEnd(20)} ${n}`);
    return 0;
  }
  console.error(usage('<query|new|check|stats> …'));
  return 1;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(cliArgs());
}
