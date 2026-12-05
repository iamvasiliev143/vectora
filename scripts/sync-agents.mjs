// Project agents: the canonical files live in .agents/agents/<name>.md, Claude Code reads .claude/agents, Codex reads .codex/agents.
// The script checks ALL canonical agents and skills, then generates runtime files only for the agents of the active profile
// (.agents/org.config.json; override with --profile <name> or VECTORA_PROFILE). Generated files are not stored in git.
//
// Agent checks: kebab-case name equal to the file name; single-line description; department and tier from the config;
// non-empty roles and skills; skills exist; an extended agent names a core fallback agent; required body sections
// (scripts/lib/org.mjs AGENT_SECTIONS); KPI ids exist in docs/organization/metrics.md; the body has no '''.
// Skill checks: name equal to the folder; description; metadata.category from the config; required sections
// (SKILL_SECTIONS); used by at least one agent; relative links in its .md files exist.
//
// Usage: npm run agents:sync — check and generate; npm run agents:check — check only (part of check:docs).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  AGENT_SECTIONS,
  NAME,
  SKILL_SECTIONS,
  TIERS,
  activeAgentIds,
  headings,
  loadAgents,
  loadConfig,
  loadMetricIds,
  loadSkills,
  profileName,
  projectExtraAgents,
  successorOf,
  section,
} from './lib/org.mjs';
import { generateRuntimes } from './lib/runtimes.mjs';
import { skillFolderHash } from './lib/skills-lock.mjs';

const root = resolve(import.meta.dirname, '..');
const preambleFile = join(root, '.agents', 'agent-preamble.md');
const checkOnly = process.argv.includes('--check');

const errors = [];
const config = loadConfig(root);
const agents = loadAgents(root);
const skills = loadSkills(root);
const skillIds = new Set(skills.filter((s) => !s.missing).map((s) => s.id));
const metricIds = loadMetricIds(root);
const tierOf = new Map(agents.map((a) => [a.id, a.meta.tier]));

if (!existsSync(join(root, '.agents', 'agents'))) {
  console.error('Directory not found: .agents/agents');
  process.exit(1);
}

for (const { id, file, parsed, meta, body } of agents) {
  if (!parsed) {
    errors.push(`${file}: missing frontmatter block`);
    continue;
  }
  if (!NAME.test(id)) errors.push(`${file}: agent name must be kebab-case`);
  if (meta.name !== id) errors.push(`${file}: name "${meta.name}" does not match the file name`);
  if (!meta.description) errors.push(`${file}: missing description`);
  for (const key of ['name', 'description']) {
    if (typeof meta[key] === 'string' && /^[>|]/.test(meta[key])) errors.push(`${file}: ${key} must be a single line`);
  }
  if (!TIERS.includes(meta.tier)) errors.push(`${file}: tier must be one of ${TIERS.join(', ')}`);
  if (!meta.department) errors.push(`${file}: missing department`);
  else if (config.departments && !config.departments.includes(meta.department)) {
    errors.push(`${file}: department "${meta.department}" is not listed in .agents/org.config.json`);
  }
  if (!Array.isArray(meta.roles) || meta.roles.length === 0) errors.push(`${file}: missing roles list`);
  if (!Array.isArray(meta.skills) || meta.skills.length === 0) errors.push(`${file}: missing skills list`);
  for (const skill of Array.isArray(meta.skills) ? meta.skills : []) {
    if (!NAME.test(skill)) errors.push(`${file}: skill name "${skill}" must be kebab-case`);
    else if (!skillIds.has(skill)) errors.push(`${file}: skill ${skill} not found in .agents/skills`);
  }
  if (meta.tier === 'extended') {
    if (!meta.fallback) errors.push(`${file}: an extended agent needs a fallback (a core agent covering its zone when it is inactive)`);
    else if (tierOf.get(meta.fallback) !== 'core') errors.push(`${file}: fallback "${meta.fallback}" must be an existing core agent`);
  }
  const present = new Set(headings(body));
  for (const s of AGENT_SECTIONS) if (!present.has(s)) errors.push(`${file}: missing section "## ${s}"`);
  if (metricIds) {
    for (const m of section(body, 'KPIs').matchAll(/`([a-z0-9-]+)`/g)) {
      if (!metricIds.has(m[1])) errors.push(`${file}: KPI "${m[1]}" is not defined in docs/organization/metrics.md`);
    }
  }
  if (body.includes("'''")) errors.push(`${file}: body must not contain '''`);
}

const usedSkills = new Set(agents.flatMap(({ meta }) => (Array.isArray(meta.skills) ? meta.skills : [])));

function listMd(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...listMd(full));
    else if (e.name.endsWith('.md')) out.push(full);
  }
  return out;
}

for (const skill of skills) {
  const label = `skill ${skill.id}`;
  if (skill.missing) {
    errors.push(`${label}: missing SKILL.md`);
    continue;
  }
  if (!skill.parsed) {
    errors.push(`${label}: missing frontmatter block`);
    continue;
  }
  const { meta, body } = skill;
  if (meta.name !== skill.id) errors.push(`${label}: frontmatter name "${meta.name ?? ''}" does not match the folder`);
  if (!meta.description) errors.push(`${label}: missing description`);
  if (skill.external) {
    // Taken in as is (skills-lock.json or .agents/vendor-skills.lock.json): its own format, but the folder must match the recorded hash.
    const actual = skillFolderHash(dirname(skill.path));
    if (actual !== skill.external.computedHash) errors.push(`${label}: folder differs from ${skill.external.vendor ? '.agents/vendor-skills.lock.json' : 'skills-lock.json'} (third-party skills are kept as is; re-run the intake to update)`);
    continue;
  }
  const category = meta.metadata?.category;
  if (!category) errors.push(`${label}: missing metadata.category`);
  else if (config.skillCategories && !config.skillCategories.includes(category)) {
    errors.push(`${label}: category "${category}" is not listed in .agents/org.config.json`);
  }
  const present = new Set(headings(body));
  for (const s of SKILL_SECTIONS) if (!present.has(s)) errors.push(`${label}: missing section "## ${s}"`);
  if (!usedSkills.has(skill.id)) errors.push(`${label}: not used by any agent`);
  const skillDir = dirname(skill.path);
  for (const file of listMd(skillDir)) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split('#')[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      if (!existsSync(resolve(dirname(file), decodeURI(target)))) {
        errors.push(`${label}: broken link ${m[1]} in ${file.slice(skillDir.length + 1)}`);
      }
    }
  }
}

// Profiles and stack mapping reference existing agents and departments.
const agentIds = new Set(agents.map((a) => a.id));
for (const [name, p] of Object.entries(config.profiles ?? {})) {
  for (const id of [...(p.agents ?? []), ...(p.exclude ?? [])]) if (!agentIds.has(id)) errors.push(`profile ${name}: agent "${id}" does not exist`);
  for (const d of p.departments ?? []) if (config.departments && !config.departments.includes(d)) errors.push(`profile ${name}: department "${d}" does not exist`);
}
for (const [old, next] of Object.entries(config.retiredAgents ?? {})) {
  if (agentIds.has(old)) errors.push(`org.config retiredAgents: "${old}" still exists as an agent`);
  if (!agentIds.has(successorOf(config, old))) errors.push(`org.config retiredAgents.${old}: successor "${next}" does not exist`);
}
// Team routing (policies/team-routing.json): concerns name existing agents and terms that can match a request.
const teamRoutingFile = join(root, 'policies', 'team-routing.json');
if (existsSync(teamRoutingFile)) {
  const tr = JSON.parse(readFileSync(teamRoutingFile, 'utf8'));
  const ids = new Set();
  for (const c of tr.concerns ?? []) {
    if (ids.has(c.id)) errors.push(`team-routing: concern "${c.id}" is defined twice`);
    ids.add(c.id);
    for (const a of c.agents ?? []) if (!agentIds.has(a)) errors.push(`team-routing: concern "${c.id}" names agent "${a}", which does not exist`);
    for (const t of c.terms ?? []) {
      if (typeof t !== 'string' || !/[\p{L}\p{N}]/u.test(t) || t !== t.toLowerCase().trim()) errors.push(`team-routing: concern "${c.id}" term ${JSON.stringify(t)} must be lower case and contain a letter or digit`);
    }
  }
  for (const [stem, terms] of Object.entries(tr.lexicon ?? {})) {
    if (stem.replace(/\$$/, '').length < 2 || typeof terms !== 'string' || !terms.trim()) errors.push(`team-routing: lexicon entry ${JSON.stringify(stem)} needs a stem of 2+ characters and English terms`);
  }
}
for (const [tech, ids] of Object.entries(config.stackAgents ?? {})) {
  for (const id of ids) if (!agentIds.has(id)) errors.push(`org.config stackAgents.${tech}: agent "${id}" does not exist`);
}

let profile;
let active;
let extra = [];
try {
  profile = profileName(config);
  for (const id of config.project?.agents?.extra ?? []) {
    if (config.retiredAgents?.[id]) console.warn(`agents: vectora-kit.yml agents.extra: "${id}" was merged into "${successorOf(config, id)}" (docs/framework/adr/0009-minimal-agent-roster.md); rename it`);
  }
  extra = projectExtraAgents(config);
  for (const id of extra) if (!agentIds.has(id)) errors.push(`vectora-kit.yml agents.extra: agent "${id}" does not exist`);
  active = activeAgentIds(agents, config, profile, { extra });
} catch (e) {
  errors.push(e.message);
}
for (const id of config.alwaysLinkSkills ?? []) {
  if (!skillIds.has(id)) errors.push(`.agents/org.config.json: alwaysLinkSkills names a missing skill ${id}`);
}

if (errors.length) {
  for (const e of errors) console.error(`agents: ${e}`);
  console.error(`
agents: ${errors.length} problem(s)`);
  process.exit(1);
}

if (checkOnly) {
  console.log(`agents:check — no problems (agents: ${agents.length}, skills: ${skills.length}, profile "${profile}": ${active.size} active)`);
  process.exit(0);
}

const runtimes = new Set(Array.isArray(config.project?.runtimes) ? config.project.runtimes : ['claude', 'codex']);
const generated = generateRuntimes(root, { agents: agents.filter((a) => active.has(a.id)), skills, config, runtimes, preambleFile });
console.log(`agents:sync — profile "${profile}": ${active.size} of ${agents.length} agents generated (${generated.join(', ')})`);
