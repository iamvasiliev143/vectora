// Memory loader: builds the context pack for one agent and one task, in the order the preamble prescribes —
// AGENTS.md → agent profile → selected skills → Project Brain results — within a token budget.
// Skill selection: the agent's skills ranked by relevance to the task; process skills listed in
// ALWAYS stay in. Tokens are estimated as characters / 4; items beyond the budget are dropped
// lowest-priority first (brain results, then less relevant skills) and reported.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAgents, loadProjectConfig, loadSkills } from '../scripts/lib/org.mjs';
import { loadEntries, search } from '../scripts/brain.mjs';

const ALWAYS = new Set(['task-execution', 'project-brain']);
export const estimateTokens = (text) => Math.ceil(String(text).length / 4);

function fileItem(root, path, reason, priority) {
  const full = join(root, path);
  const text = existsSync(full) ? readFileSync(full, 'utf8') : '';
  return { path, reason, priority, tokens: estimateTokens(text) };
}

export function selectSkills(root, agentId, task) {
  const agent = loadAgents(root).find((a) => a.id === agentId);
  if (!agent) throw new Error(`agent ${agentId} not found`);
  const ids = Array.isArray(agent.meta.skills) ? agent.meta.skills : [];
  const skills = loadSkills(root).filter((s) => ids.includes(s.id));
  if (!task) return ids.map((id) => ({ id, score: 0, always: ALWAYS.has(id) }));
  const docs = skills.map((s) => ({ path: s.id, type: 'skill', status: 'active', title: s.id, tags: [], body: String(s.meta.description ?? ''), brain: false }));
  const scored = new Map(search(docs, task, { limit: ids.length }).map((r) => [r.path, r.score]));
  return ids
    .map((id) => ({ id, score: scored.get(id) ?? 0, always: ALWAYS.has(id) }))
    .sort((a, b) => Number(b.always) - Number(a.always) || b.score - a.score);
}

export function loadContext(root, agentId, task = '', { budgetTokens = 24000, brainLimit = 5 } = {}) {
  const skills = selectSkills(root, agentId, task);
  const items = [
    fileItem(root, 'AGENTS.md', 'repository rules', 0),
    fileItem(root, `.agents/agents/${agentId}.md`, 'agent profile', 0),
    fileItem(root, '.agents/agent-preamble.md', 'shared operating rules', 0),
    ...skills.map((s, i) => fileItem(root, `.agents/skills/${s.id}/SKILL.md`, s.always ? 'process skill' : `skill (relevance ${s.score})`, s.always ? 1 : 2 + i)),
  ];
  const memoryOn = loadProjectConfig(root)?.memory?.enabled !== false;
  const brain = task && memoryOn ? search(loadEntries(root).filter((d) => d.type !== 'agent' && d.type !== 'skill'), task, { limit: brainLimit }) : [];
  items.push(...brain.map((r, i) => ({ ...fileItem(root, r.path, `Project Brain: ${r.type}`, 100 + i), snippet: r.snippet })));

  const kept = [];
  const dropped = [];
  let total = 0;
  for (const item of [...items].sort((a, b) => a.priority - b.priority)) {
    if (item.priority > 0 && total + item.tokens > budgetTokens) dropped.push(item);
    else {
      kept.push(item);
      total += item.tokens;
    }
  }
  return { agent: agentId, task, budgetTokens, totalTokens: total, files: kept, dropped, skills: skills.map((s) => s.id) };
}

export function renderContext(pack) {
  return [
    `Context for \`${pack.agent}\` (~${pack.totalTokens} of ${pack.budgetTokens} tokens). Read in this order:`,
    ...pack.files.map((f, i) => `${i + 1}. ${f.path} — ${f.reason}${f.snippet ? ` — "${f.snippet}"` : ''}`),
    ...(pack.dropped.length ? ['', `Dropped for budget: ${pack.dropped.map((d) => d.path).join(', ')}`] : []),
  ].join('\n');
}
