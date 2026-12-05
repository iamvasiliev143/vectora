// Framework structure check (npm run check:framework). Keeps the operating system consistent:
//   1. Every framework directory has a README.md, and every .md file in it is linked from that directory's README
//      (directly or from a README of a parent directory inside the same framework directory).
//   2. Workflows, playbooks, checklists and standards have their required sections.
//   3. Agents named in workflow "Actors" and playbook "Roles" sections exist.
//   4. Backticked repository paths (templates/…, checklists/…, playbooks/…, workflows/…, standards/…, policies/…,
//      prompts/…, framework docs/…, project-brain/…, evals/…, examples/…, integrations/…) in agents, skills, policies and
//      framework documents point to existing files.
// Exit code 1 — problems found.
import { findRoot, kitPath } from './lib/layout.mjs';
import { BLOCK_BODY_RE, HASH_BLOCK_BODY_RE } from './lib/kit-files.mjs';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { headings, loadAgents, section } from './lib/org.mjs';
import { classify, frameworkFiles, loadManifest } from './lib/manifest.mjs';

const root = findRoot(import.meta.dirname);
const problems = [];
const toPosix = (p) => p.split(sep).join('/');
const rel = (f) => toPosix(relative(root, f));

export const FRAMEWORK_DIRS = ['workflows', 'playbooks', 'templates', 'checklists', 'standards', 'policies', 'prompts', 'project-brain', 'evals', 'examples', 'integrations', 'docs', 'scripts', 'runtime'];
// In an installed project the folders Vectora Kit owns are under vectora-kit/ (ADR 0016); at(d) finds them in either layout.
const at = (d) => join(root, kitPath(root, d));
// Present in the framework source only; not installed into projects.
const OPTIONAL_DIRS = new Set(['examples']);

export const REQUIRED = {
  workflows: ['Purpose', 'Trigger', 'Actors', 'Inputs', 'Sequence', 'Parallel execution', 'Checkpoints', 'Quality gates', 'Escalation', 'Outputs and artifacts'],
  playbooks: ['Trigger and detection', 'Severity', 'Roles', 'Immediate actions', 'Diagnosis', 'Mitigation', 'Recovery', 'Verification', 'Communication', 'Follow-up'],
  checklists: ['When to use', 'Checklist', 'Evidence'],
  standards: ['Scope', 'Rules', 'Checks'],
};

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function linksIn(file) {
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  const out = new Set();
  for (const m of text.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(m[1])) continue;
    out.add(resolve(dirname(file), decodeURI(m[1])));
  }
  return out;
}

// 1. READMEs and incoming links inside each framework directory.
for (const d of FRAMEWORK_DIRS) {
  const dir = at(d);
  if (!existsSync(dir)) {
    if (!OPTIONAL_DIRS.has(d)) problems.push(`${kitPath(root, d)}/: directory missing`);
    continue;
  }
  if (!existsSync(join(dir, 'README.md'))) problems.push(`${kitPath(root, d)}/: missing README.md`);
  if (d === 'docs' || d === 'scripts' || d === 'runtime') continue; // docs/ incoming links are enforced by check:links; scripts/ has code
  const files = walk(dir).filter((f) => f.endsWith('.md'));
  const readmes = files.filter((f) => f.endsWith('README.md'));
  const linked = new Set(readmes.flatMap((r) => [...linksIn(r)]));
  for (const f of files) {
    if (f.endsWith('README.md')) {
      const parentReadme = join(dirname(dirname(f)), 'README.md');
      if (dirname(f) !== dir && !linked.has(f) && existsSync(parentReadme)) problems.push(`${rel(f)}: not linked from ${rel(parentReadme)}`);
      continue;
    }
    if (d === 'project-brain') continue; // brain entries are found by search, validated by brain -- check
    if (d === 'examples' || d === 'evals') {
      // nested example and eval material is linked from the nearest README
      const near = join(dirname(f), 'README.md');
      if (existsSync(near) && near !== f && !linksIn(near).has(f) && !linked.has(f)) problems.push(`${rel(f)}: not linked from ${rel(near)}`);
      continue;
    }
    if (!linked.has(f)) problems.push(`${rel(f)}: not linked from any README in ${kitPath(root, d)}/`);
  }
}

// 2. Required sections.
for (const [d, required] of Object.entries(REQUIRED)) {
  for (const f of walk(at(d)).filter((x) => x.endsWith('.md') && !x.endsWith('README.md'))) {
    const present = new Set(headings(readFileSync(f, 'utf8')));
    for (const s of required) if (!present.has(s)) problems.push(`${rel(f)}: missing section "## ${s}"`);
    if (d === 'checklists' && !/- \[ \]/.test(readFileSync(f, 'utf8'))) problems.push(`${rel(f)}: no checklist items`);
  }
}

// 3. Agents named in actor sections exist.
const agentIds = new Set(loadAgents(root).map((a) => a.id));
for (const [d, title] of [['workflows', 'Actors'], ['playbooks', 'Roles']]) {
  for (const f of walk(at(d)).filter((x) => x.endsWith('.md') && !x.endsWith('README.md'))) {
    const text = section(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), title);
    for (const m of text.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+|sre)`/g)) {
      if (!agentIds.has(m[1])) problems.push(`${rel(f)}: actor \`${m[1]}\` is not an agent`);
    }
  }
}

// 4. Backticked repository paths exist, in either layout (framework folders at the root or under vectora-kit/).
// docs/ is checked only for framework-owned documents; other docs/ paths in skills name project documents
// that a project creates (for example docs/performance-budgets.md).
const PATH =
  /`((?:(?:vectora-kit\/)?(?:templates|checklists|playbooks|workflows|standards|prompts|evals|integrations|docs\/(?:organization|catalog))|policies|project-brain|examples|docs\/(?:adr|rfc))\/[A-Za-z0-9._/-]+\.(?:md|json)|docs\/(?:README|glossary)\.md|(?:vectora-kit\/)?docs\/(?:agents|architecture|concepts|getting-started|roadmap)\.md)`/g;
const scanned = [
  ...walk(join(root, '.agents')).filter((f) => f.endsWith('.md')),
  ...[...FRAMEWORK_DIRS, 'docs/framework', 'docs/organization'].flatMap((d) => walk(at(d)).filter((f) => f.endsWith('.md'))),
  join(root, 'AGENTS.md'),
  join(root, 'README.md'),
];
// Decision records describe the state when they were written; their paths are not checked.
const RECORDS = /[\\/]docs[\\/]framework[\\/](adr|rfc)[\\/]/;
for (const f of scanned) {
  if (!existsSync(f) || !statSync(f).isFile() || RECORDS.test(f)) continue;
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(PATH)) {
    if (m[1].includes('<') || /NNNN|YYYY/.test(m[1])) continue;
    if (!existsSync(join(root, m[1]))) problems.push(`${rel(f)}: referenced path ${m[1]} does not exist`);
  }
}

// 5. Framework files are self-contained: links from managed files point only to managed, seed or block files,
//    and anchors only into managed files or into the Vectora Kit block of block files — so an installed copy has no broken links.
const manifest = loadManifest(root);
if (manifest) {
  const BLOCK_ANCHORS = new Set(blockAnchors());
  const installed = frameworkFiles(root, manifest);
  for (const p of [...installed.managed, ...installed.seed].filter((x) => x.endsWith('.md'))) {
    const file = join(root, p);
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(m[1]) || m[1].startsWith('#')) continue;
      const [target, anchor] = m[1].split('#');
      const abs = resolve(dirname(file), decodeURI(target));
      const rp = rel(abs);
      if (existsSync(abs) && statSync(abs).isDirectory()) {
        problems.push(`${p}: links to a directory ${m[1]} — link to its README instead`);
        continue;
      }
      const cls = classify(manifest, rp);
      if (cls === 'project' || cls === 'exclude') problems.push(`${p}: framework file links to ${rp}, which is not installed with the framework (${cls})`);
      else if (anchor && cls === 'seed') problems.push(`${p}: anchor into a project-owned file ${rp}#${anchor}`);
      else if (anchor && cls === 'block' && !BLOCK_ANCHORS.has(`${rp}#${anchor}`)) problems.push(`${p}: anchor ${rp}#${anchor} is outside the Vectora Kit block`);
    }
  }
}

// 6. This repository's .gitignore block equals the manifest (the installer writes the manifest version).
if (manifest?.gitignore && existsSync(join(root, '.gitignore'))) {
  const m = readFileSync(join(root, '.gitignore'), 'utf8').replace(/\r\n/g, '\n').match(HASH_BLOCK_BODY_RE);
  if (!m || m[1].trimEnd() !== manifest.gitignore.join('\n')) problems.push('.gitignore: the vectora-kit block differs from vectora-kit/manifest.json gitignore');
}

// Anchors available inside the Vectora Kit block of AGENTS.md and docs/README.md.
function blockAnchors() {
  const out = [];
  for (const f of ['AGENTS.md', 'docs/README.md']) {
    const full = join(root, f);
    if (!existsSync(full)) continue;
    const block = readFileSync(full, 'utf8').replace(/\r\n/g, '\n').match(BLOCK_BODY_RE);
    for (const h of block ? [...headings(block[1], 2), ...headings(block[1], 3)] : []) {
      out.push(`${f}#${h.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replace(/ /g, '-')}`);
    }
  }
  return out;
}

if (problems.length) {
  for (const p of problems) console.error(`framework: ${p}`);
  console.error(`\ncheck:framework — ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('check:framework — no problems');
