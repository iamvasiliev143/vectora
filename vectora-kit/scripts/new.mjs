// Scaffolds artifacts to their standards. Files are created as drafts; fill every section, then run the checks.
// Usage:
//   npm run new -- agent <id> --department <dept> [--tier extended] [--fallback <core agent>] [--readonly]
//   npm run new -- skill <id> --category <category> [--agent <agent id to attach to>]
//   npm run new -- adr "<title>"
//   npm run new -- rfc "<title>"
import { findRoot, kitPath } from './lib/layout.mjs';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NAME, loadConfig } from './lib/org.mjs';
import { cliArgs, isMain } from './lib/entry.mjs';
import { detectPackageManager, scriptHint } from './lib/package-manager.mjs';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const today = () => new Date().toISOString().slice(0, 10);

export function scaffoldAgent(root, id, { department, tier = 'extended', fallback = 'software-engineer', readonly = false } = {}) {
  if (!NAME.test(id)) throw new Error('agent id must be kebab-case');
  const config = loadConfig(root);
  if (!department || (config.departments && !config.departments.includes(department))) throw new Error(`--department must be one of: ${(config.departments ?? []).join(', ')}`);
  const file = join(root, '.agents', 'agents', `${id}.md`);
  if (existsSync(file)) throw new Error(`exists: .agents/agents/${id}.md`);
  const title = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const body = `---
name: ${id}
description: <What it does and when to call it — with keywords (keyword, keyword)>
department: ${department}
tier: ${tier}
${tier === 'extended' ? `fallback: ${fallback}\n` : ''}${readonly ? 'readonly: true\n' : ''}roles:
  - ${title}
skills:
  - project-brain
---

# ${title}

## Mission

<One sentence: the outcome this agent is accountable for.>

## Responsibilities

- <responsibility>

## Scope

**In scope**

- <files, result types>

**Out of scope**

- <excluded zone> — \`<owning agent>\`.

## Inputs

- <input>

## Outputs

- <output and its template>

## Tools

- Mode: **${readonly ? 'read-only' : 'edit'}**.
- \`npm run brain -- query "<topic>"\` — Project Brain search before any decision.

## Constraints

- <agent-specific constraint; shared rules come from the preamble>

## Escalation

- <situation> — <who>.

## Example

<Input → output, concrete and synthetic.>

## KPIs

Definitions and targets — [metrics dictionary](../../${kitPath(root, 'docs/organization/metrics.md')}).

- \`first-pass-acceptance\` — <note>

## Success criteria

- <observable criterion>

## Prompt template

\`\`\`text
You are the ${title} agent. Mission: <mission>
Task: {{link to the issue or task card}}
Context: {{links}}
${readonly ? 'Mode: read-only — produce a report; do not change files.' : 'Allowed files: {{paths}}'}
Produce: <outputs>.
Done when: <success criteria>.
Finish with a handoff report (${kitPath(root, 'templates/handoff-report.md')}) and name the next owner.
\`\`\`
`;
  writeFileSync(file, body);
  return `.agents/agents/${id}.md`;
}

export function scaffoldSkill(root, id, { category, agent } = {}) {
  if (!NAME.test(id)) throw new Error('skill id must be kebab-case');
  const config = loadConfig(root);
  if (!category || (config.skillCategories && !config.skillCategories.includes(category))) throw new Error(`--category must be one of: ${(config.skillCategories ?? []).join(', ')}`);
  const dir = join(root, '.agents', 'skills', id);
  if (existsSync(dir)) throw new Error(`exists: .agents/skills/${id}`);
  mkdirSync(dir, { recursive: true });
  const title = id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  writeFileSync(join(dir, 'SKILL.md'), `---
name: ${id}
description: ${title} — <what it covers>. Use when <situation> (<keywords>).
metadata:
  category: ${category}
---

# ${title}

## Purpose

<Why this method exists.>

**Use when:** <…> **Not for:** <…>

## Inputs

- <input>

## Outputs

- <output>

## Read first

- [Project Brain](../../../project-brain/README.md) — \`npm run brain -- query "${id.replace(/-/g, ' ')}"\`.

## Steps

1. **<Step>.** <What to do.>
   Done when <observable criterion>.

## Best practices

- <practice>

## Common mistakes

- <mistake>

## Example

<Concrete, synthetic example.>

## Reusable prompt

\`\`\`text
Apply the ${title} skill (.agents/skills/${id}/SKILL.md).
Context: {{…}}
<instruction>
Return: <outputs>.
\`\`\`
`);
  if (agent) {
    const file = join(root, '.agents', 'agents', `${agent}.md`);
    if (!existsSync(file)) throw new Error(`agent ${agent} not found`);
    const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    writeFileSync(file, text.replace(/\nskills:\n/, `\nskills:\n  - ${id}\n`));
  }
  return `.agents/skills/${id}/SKILL.md`;
}

export function scaffoldAdr(root, title) {
  const dir = join(root, 'docs', 'adr');
  const nums = readdirSync(dir).map((f) => f.match(/^(\d{4})-/)).filter(Boolean).map((m) => Number(m[1]));
  const n = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0');
  const rel = `docs/adr/${n}-${slug(title)}.md`;
  const tpl = readFileSync(join(root, kitPath(root, 'templates/adr.md')), 'utf8').match(/```markdown\n([\s\S]*?)```/)[1];
  writeFileSync(join(root, rel), tpl.replace('NNNN. <Short decision title>', `${n}. ${title}`).replace('YYYY-MM-DD', today()));
  return rel;
}

export function scaffoldRfc(root, title) {
  const rel = `docs/rfc/${today()}-${slug(title)}.md`;
  if (existsSync(join(root, rel))) throw new Error(`exists: ${rel}`);
  const tpl = readFileSync(join(root, kitPath(root, 'templates/rfc.md')), 'utf8').match(/```markdown\n([\s\S]*?)```/)[1];
  writeFileSync(join(root, rel), tpl.replace('<question>', title));
  return rel;
}

function main(argv) {
  const root = findRoot(import.meta.dirname);
  const pm = detectPackageManager(root);
  const [kind, name] = argv;
  const opt = (k) => {
    const i = argv.indexOf(k);
    return i === -1 ? undefined : argv[i + 1];
  };
  const scaffold = () => {
    if (!name && ['agent', 'skill', 'adr', 'rfc'].includes(kind)) throw new Error('a name or title is required');
    if (kind === 'agent') return scaffoldAgent(root, name, { department: opt('--department'), tier: opt('--tier') ?? 'extended', fallback: opt('--fallback') ?? 'software-engineer', readonly: argv.includes('--readonly') });
    if (kind === 'skill') return scaffoldSkill(root, name, { category: opt('--category'), agent: opt('--agent') });
    if (kind === 'adr') return scaffoldAdr(root, name);
    if (kind === 'rfc') return scaffoldRfc(root, name);
    throw new Error(`Usage: ${scriptHint(pm, 'new', 'agent <id> --department <d> | skill <id> --category <c> | adr "<title>" | rfc "<title>"')}`);
  };
  try {
    const path = scaffold();
    console.log(`new: created ${path} — fill in every <placeholder>, then: ${kind === 'adr' ? 'add it to docs/adr/README.md' : kind === 'rfc' ? 'add it to docs/rfc/README.md' : `${pm} run catalog && ${pm} run agents:sync && ${pm} run check`}`);
    return 0;
  } catch (e) {
    console.error(`new: ${e.message}`);
    return 1;
  }
}

if (isMain(import.meta.url)) {
  process.exitCode = main(cliArgs());
}
