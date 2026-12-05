// Shared model of the AI organization: frontmatter parsing, loading agents and skills,
// organization config and activation profiles. Used by sync-agents, link-agent-skills,
// catalog, validate-framework, brain and gates. No external dependencies.
import { configFile, profileFromEnv } from './kit-files.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseYaml } from './yaml.mjs';
import { loadSkillsLock } from './skills-lock.mjs';

// Agent, skill and metric ids are substituted into YAML, TOML and paths — kebab-case only.
export const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const AGENT_SECTIONS = [
  'Mission',
  'Responsibilities',
  'Scope',
  'Inputs',
  'Outputs',
  'Tools',
  'Constraints',
  'Escalation',
  'Example',
  'KPIs',
  'Success criteria',
  'Prompt template',
];

export const SKILL_SECTIONS = [
  'Purpose',
  'Inputs',
  'Outputs',
  'Steps',
  'Best practices',
  'Common mistakes',
  'Example',
  'Reusable prompt',
];

export const TIERS = ['core', 'extended'];

// Supported YAML subset: `key: value`, `key:` followed by `  - item` (list)
// or by `  child: value` (one-level map). Multi-line scalars (`>`, `|`) are not supported.
export function parseFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return null;
  const meta = {};
  let openKey = null;
  for (const line of match[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && openKey) {
      if (!Array.isArray(meta[openKey])) meta[openKey] = [];
      meta[openKey].push(unquote(item[1].trim()));
      continue;
    }
    const child = line.match(/^\s+([a-z_][a-z0-9_-]*):\s*(.*)$/i);
    if (child && openKey) {
      if (Array.isArray(meta[openKey]) && meta[openKey].length === 0) meta[openKey] = {};
      if (!Array.isArray(meta[openKey])) meta[openKey][child[1]] = scalar(child[2]);
      continue;
    }
    const pair = line.match(/^([a-z_][a-z0-9_]*):\s*(.*)$/i);
    if (!pair) continue;
    const [, key, value] = pair;
    if (value === '') {
      meta[key] = [];
      openKey = key;
    } else if (/^\[.*\]$/.test(value.trim())) {
      meta[key] = value
        .trim()
        .slice(1, -1)
        .split(',')
        .map((s) => unquote(s.trim()))
        .filter(Boolean);
      openKey = null;
    } else {
      meta[key] = scalar(value);
      openKey = null;
    }
  }
  return { meta, body: match[2].trim() };
}

function unquote(value) {
  return value.replace(/^(['"])(.*)\1$/, '$2');
}

function scalar(value) {
  const v = unquote(value.trim());
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v;
}

// Level-2 headings of a Markdown body, outside fenced code blocks.
export function headings(body, level = 2) {
  const out = [];
  let fence = null;
  for (const line of body.split('\n')) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (f) {
      if (fence === null) fence = f[1];
      else if (f[1][0] === fence[0] && line.trim() === f[1]) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const h = line.match(new RegExp(`^#{${level}}\\s+(.+?)\\s*$`));
    if (h) out.push(h[1]);
  }
  return out;
}

// Text of one level-2 section (until the next level-2 heading).
export function section(body, title) {
  const lines = body.split('\n');
  const start = lines.findIndex((l) => l.trim() === `## ${title}`);
  if (start === -1) return '';
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join('\n');
}

export function loadAgents(root) {
  const dir = join(root, '.agents', 'agents');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .sort()
    .map((file) => {
      const parsed = parseFrontmatter(readFileSync(join(dir, file), 'utf8'));
      return { id: file.replace(/\.md$/, ''), file, path: join(dir, file), parsed, meta: parsed?.meta ?? {}, body: parsed?.body ?? '' };
    });
}

export function loadSkills(root) {
  const dir = join(root, '.agents', 'skills');
  if (!existsSync(dir)) return [];
  const lock = loadSkillsLock(root);
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .map((id) => {
      const path = join(dir, id, 'SKILL.md');
      const external = lock[id] ?? null; // third-party skill from skills-lock.json, kept in its own format
      if (!existsSync(path)) return { id, path, missing: true, external, meta: {}, body: '' };
      const parsed = parseFrontmatter(readFileSync(path, 'utf8'));
      return { id, path, parsed, external, meta: parsed?.meta ?? {}, body: parsed?.body ?? '' };
    });
}

const DEFAULT_CONFIG = {
  profile: 'full',
  departments: null,
  skillCategories: null,
  profiles: { full: { tiers: TIERS } },
  alwaysLinkSkills: [],
};

// Organization config (.agents/org.config.json) + profiles (.agents/profiles/*.json, file name = profile name)
// + project config (vectora-kit.yml). Profiles in the folder override same-named profiles in the config file.
export function loadConfig(root) {
  const file = join(root, '.agents', 'org.config.json');
  const raw = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const profiles = { ...DEFAULT_CONFIG.profiles, ...(raw.profiles ?? {}) };
  const dir = join(root, '.agents', 'profiles');
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
      profiles[f.replace(/\.json$/, '')] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    }
  }
  return { ...DEFAULT_CONFIG, ...raw, profiles, file: existsSync(file) ? file : null, project: loadProjectConfig(root) };
}

// Project config: vectora-kit.yml at the repository root (project, stack, agents, memory, quality, runtimes);
// the pre-3.0 .aios.yml is read with a warning (scripts/lib/kit-files.mjs).
export function loadProjectConfig(root) {
  const name = configFile(root);
  if (!name) return null;
  try {
    return parseYaml(readFileSync(join(root, name), 'utf8'));
  } catch (e) {
    throw new Error(`${name}: ${e.message}`);
  }
}

// Profile resolution order: --profile <name> argument, VECTORA_PROFILE variable, vectora-kit.yml agents.profile,
// the organization default.
export function profileName(config, argv = process.argv, env = process.env) {
  const i = argv.indexOf('--profile');
  if (i !== -1 && argv[i + 1]) return argv[i + 1];
  const eq = argv.find((a) => a.startsWith('--profile='));
  if (eq) return eq.slice('--profile='.length);
  return profileFromEnv(env) || config.project?.agents?.profile || config.profile;
}

// The agent that now owns the zone of a removed agent (org.config "retiredAgents", ADR 0009); other ids are returned
// unchanged. Lets projects that still name a merged agent keep working while they migrate.
export function successorOf(config, id) {
  const retired = config.retiredAgents ?? {};
  const seen = new Set();
  let current = id;
  while (Object.hasOwn(retired, current) && typeof retired[current] === 'string' && !seen.has(current)) {
    seen.add(current);
    current = retired[current];
  }
  return current;
}

// Agents the project config adds on top of the profile: agents.extra, plus agents mapped from the
// declared stack via org.config "stackAgents" unless agents.auto_stack is false.
export function projectExtraAgents(config) {
  const p = config.project;
  if (!p) return [];
  const extra = Array.isArray(p.agents?.extra) ? p.agents.extra.map((id) => successorOf(config, id)) : [];
  if (p.agents?.auto_stack !== false && p.stack && config.stackAgents) {
    const techs = Object.values(p.stack).flatMap((v) => (Array.isArray(v) ? v : [v])).map((t) => String(t).toLowerCase());
    for (const t of techs) extra.push(...(config.stackAgents[t] ?? []));
  }
  return [...new Set(extra)];
}

// Agents active in a profile: by tier, by department, or listed explicitly; minus exclusions.
// Pass { extra } to add project-specific agents (see projectExtraAgents).
export function activeAgentIds(agents, config, name, { extra = [] } = {}) {
  const profile = config.profiles?.[name];
  if (!profile) throw new Error(`profile "${name}" is not defined (.agents/profiles/ or .agents/org.config.json)`);
  const tiers = new Set(profile.tiers ?? []);
  const departments = new Set(profile.departments ?? []);
  const explicit = new Set([...(profile.agents ?? []), ...extra]);
  const excluded = new Set(profile.exclude ?? []);
  return new Set(
    agents
      .filter(({ id, meta }) => tiers.has(meta.tier) || departments.has(meta.department) || explicit.has(id))
      .filter(({ id }) => !excluded.has(id))
      .map(({ id }) => id),
  );
}

// Metric ids from the metrics dictionary: first-column backticked ids of its tables.
export function loadMetricIds(root) {
  const file = join(root, 'docs', 'organization', 'metrics.md');
  if (!existsSync(file)) return null;
  const ids = new Set();
  for (const m of readFileSync(file, 'utf8').matchAll(/^\|\s*`([a-z0-9-]+)`\s*\|/gm)) ids.add(m[1]);
  return ids;
}
