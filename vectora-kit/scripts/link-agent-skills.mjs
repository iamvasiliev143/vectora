// Links agent skills: the canonical skills live in .agents/skills, Claude Code reads .claude/skills.
// Only the skills of the active profile are linked (skills of active agents plus alwaysLinkSkills from
// .agents/org.config.json; override with --profile <name> or VECTORA_PROFILE), plus third-party skills: the
// project's pins in skills-lock.json and the vendor skills whose stack the project declares in vectora-kit.yml.
// Every linked skill's description is loaded into each session, so the profile is the context budget.
// A link is a junction on Windows and a symlink elsewhere. Stale links are removed; an existing copy is
// replaced with a link only if its content matches the canonical folder, otherwise it warns and skips.
// Usage: npm run skills:link [-- --profile full]
import { findRoot, kitPath } from './lib/layout.mjs';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { activeAgentIds, loadAgents, loadConfig, profileName, projectExtraAgents } from './lib/org.mjs';
import { loadProjectSkillsLock, loadSkillsLock, skillFolderHash, stackTechs, vendorSkillsForStack } from './lib/skills-lock.mjs';

const root = findRoot(import.meta.dirname);
const source = join(root, '.agents', 'skills');
const target = join(root, '.claude', 'skills');
const linkType = process.platform === 'win32' ? 'junction' : 'dir';

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(relative(base, full));
  }
  return out.sort();
}

function sameContent(a, b) {
  const fa = listFiles(a);
  const fb = listFiles(b);
  if (fa.length !== fb.length || fa.some((f, i) => f !== fb[i])) return false;
  return fa.every((f) => readFileSync(join(a, f)).equals(readFileSync(join(b, f))));
}

function isLink(path) {
  try {
    return lstatSync(path).isSymbolicLink() || Boolean(readlinkSync(path));
  } catch {
    return false;
  }
}

if (!existsSync(source)) {
  console.error(`Directory not found: ${source}`);
  process.exit(1);
}

const config = loadConfig(root);
const agents = loadAgents(root);
const profile = profileName(config);
const active = activeAgentIds(agents, config, profile, { extra: projectExtraAgents(config) });
const wanted = new Set([
  ...agents.filter((a) => active.has(a.id)).flatMap((a) => (Array.isArray(a.meta.skills) ? a.meta.skills : [])),
  ...(config.alwaysLinkSkills ?? []),
  ...Object.keys(loadProjectSkillsLock(root)), // skills the project pinned were chosen on purpose
  ...vendorSkillsForStack(root, stackTechs(config.project)), // official framework skills for the declared stack (ADR 0014)
]);

mkdirSync(target, { recursive: true });

let removed = 0;
for (const entry of readdirSync(target)) {
  const to = join(target, entry);
  if (!wanted.has(entry) && isLink(to)) {
    rmSync(to, { recursive: false, force: true });
    removed++;
  }
}

// Third-party skills (skills-lock.json, .agents/vendor-skills.lock.json) are linked only while their folder matches
// the pinned hash, so a changed copy never reaches an agent session before agents:check runs.
const locked = loadSkillsLock(root);
let linked = 0;
let skipped = 0;
let tampered = 0;
for (const entry of readdirSync(source, { withFileTypes: true })) {
  if (!entry.isDirectory() || !wanted.has(entry.name)) continue;
  const from = join(source, entry.name);
  const to = join(target, entry.name);
  const pin = locked[entry.name];
  if (pin?.computedHash && skillFolderHash(from) !== pin.computedHash) {
    if (isLink(to)) rmSync(to, { recursive: false, force: true });
    console.error(`Not linking ${entry.name}: the folder differs from its pinned hash (third-party skills are kept as is; re-run the intake to update)`);
    tampered++;
    continue;
  }

  if (existsSync(to) || isLink(to)) {
    if (isLink(to)) {
      rmSync(to, { recursive: false, force: true });
    } else if (statSync(to).isDirectory() && sameContent(from, to)) {
      rmSync(to, { recursive: true, force: true });
    } else {
      console.warn(`Skipping ${entry.name}: .claude/skills contains a copy that differs from the canonical skill. Move the edits to .agents/skills and run again.`);
      skipped++;
      continue;
    }
  }
  symlinkSync(from, to, linkType);
  linked++;
}

console.log(`skills:link — profile "${profile}": linked ${linked}, removed stale ${removed}, skipped ${skipped}${tampered ? `, refused ${tampered} changed third-party skill(s)` : ''}`);
process.exit(skipped > 0 || tampered > 0 ? 1 : 0);
