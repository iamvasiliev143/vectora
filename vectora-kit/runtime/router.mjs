// Router: request → workflow, lead and team. Expands the request with the lexicon of policies/team-routing.json
// (other languages → English routing terms), ranks workflows (purpose + trigger) and agents (description + roles) with
// the same BM25 ranking as Project Brain, and assembles the team: the workflow's actors plus the specialists of the
// concerns the request touches. Every agent resolves to an assignee in the active profile: the agent itself if active,
// otherwise its core fallback.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kitPath } from '../scripts/lib/layout.mjs';
import { activeAgentIds, loadAgents, loadConfig, profileName, projectExtraAgents, section } from '../scripts/lib/org.mjs';
import { search, tokenize } from '../scripts/brain.mjs';

export function loadWorkflows(root) {
  const dir = join(root, kitPath(root, 'workflows'));
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => {
      const text = readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n');
      return {
        id: f.replace(/\.md$/, ''),
        title: text.match(/^# Workflow: (.+)$/m)?.[1] ?? f,
        purpose: section(text, 'Purpose').trim(),
        trigger: section(text, 'Trigger').trim(),
        text,
      };
    });
}

export function resolveProfile(root, profile) {
  const config = loadConfig(root);
  const name = profile ?? profileName(config);
  const agents = loadAgents(root);
  const active = activeAgentIds(agents, config, name, { extra: projectExtraAgents(config) });
  const assigneeOf = (id) => {
    const a = agents.find((x) => x.id === id);
    if (!a) return null;
    if (active.has(id)) return { agent: id, assignee: id, via: 'active' };
    const fb = a.meta.fallback;
    return { agent: id, assignee: fb && active.has(fb) ? fb : null, via: fb && active.has(fb) ? 'fallback' : 'inactive' };
  };
  return { name, agents, active, assigneeOf };
}

// Team routing rules: lexicon (stems of other languages → English routing terms) and concerns (terms → specialists).
export function loadTeamRouting(root) {
  const file = join(root, 'policies', 'team-routing.json');
  if (!existsSync(file)) return { lexicon: {}, concerns: [] };
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  return { lexicon: raw.lexicon ?? {}, concerns: raw.concerns ?? [] };
}

// The request plus English routing terms for every word the lexicon knows (prefix match on normalized stems;
// a stem ending in $ matches the whole word). English requests pass through unchanged.
export function expandRequest(request, lexicon) {
  const stems = Object.entries(lexicon).map(([stem, terms]) => {
    const exact = stem.endsWith('$');
    return { stem: tokenize(exact ? stem.slice(0, -1) : stem).join(''), exact, terms };
  });
  const added = [];
  for (const word of tokenize(request)) {
    for (const s of stems) if (s.stem && (s.exact ? word === s.stem : word.startsWith(s.stem))) added.push(s.terms);
  }
  return added.length ? `${request} ${[...new Set(added)].join(' ')}` : request;
}

// Lower case, diacritics removed, whitespace collapsed — the form both requests and terms are compared in.
const normalize = (s) => String(s).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A term matches as a whole word or phrase of the request: not inside a longer word ("access" ≠ "accessible"),
// stop words kept ("sign in" ≠ "sign"), punctuation kept ("n+1"). Terms with no letter or digit never match.
export function termMatcher(term) {
  const t = normalize(term);
  if (!/[\p{L}\p{N}]/u.test(t)) return () => false;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(t)}(?![\\p{L}\\p{N}])`, 'u');
  return (text) => re.test(text);
}

// Concerns whose terms occur in the (expanded) request.
export function detectConcerns(text, concerns) {
  const norm = normalize(text);
  return concerns
    .map((c) => ({ ...c, matched: c.terms.filter((t) => termMatcher(t)(norm)) }))
    .filter((c) => c.matched.length);
}

// Agent actors of a workflow's Sequence table, in order of first appearance.
function sequenceActors(text) {
  const out = [];
  for (const row of section(text, 'Sequence').split('\n').filter((l) => /^\|\s*\d+/.test(l))) {
    const actor = row.split('|')[2] ?? '';
    for (const m of actor.matchAll(/`([a-z0-9-]+)`/g)) if (!out.includes(m[1])) out.push(m[1]);
  }
  return out;
}

// Concern specialists whose assignee is not already an assignee of the plan: they travel with the run.
export function outsideSpecialists(team, steps) {
  const planned = new Set(steps.flatMap((s) => s.assignees.map((a) => a.assignee).filter(Boolean)));
  return team.filter((m) => m.source === 'concern' && !planned.has(m.assignee));
}

export function route(root, request, { profile, limit = 5 } = {}) {
  const org = resolveProfile(root, profile);
  const rules = loadTeamRouting(root);
  const query = expandRequest(request, rules.lexicon);
  const wfDocs = loadWorkflows(root).map((w) => ({ path: w.id, type: 'workflow', status: 'active', title: w.title, tags: [], body: `${w.purpose}\n${w.trigger}`, brain: false }));
  const workflows = search(wfDocs, query, { limit: 3 });
  const agentDocs = org.agents.map((a) => ({
    path: a.id,
    type: 'agent',
    status: 'active',
    title: a.id,
    tags: Array.isArray(a.meta.roles) ? a.meta.roles : [],
    body: String(a.meta.description ?? ''),
    brain: false,
  }));
  const agents = search(agentDocs, query, { limit }).map((r) => ({ ...org.assigneeOf(r.path), score: r.score }));
  const workflow = workflows[0]?.path ?? null;
  // The lead is the first agent actor of the chosen workflow — the workflow, not wording similarity, decides who starts.
  const wfText = workflow ? loadWorkflows(root).find((w) => w.id === workflow).text : '';
  const firstActor = section(wfText, 'Sequence').match(/^\|\s*1\b[^|]*\|\s*`([a-z0-9-]+)`/m)?.[1] ?? null;
  // The team: the workflow's actors in sequence order, then specialists of the concerns the request touches.
  // Zones of responsibility (concerns), not wording similarity, decide who joins.
  // One entry per assignee (a fallback that lands on an agent already in the team is merged into it, listed in
  // `covers`); agents with no assignee in the profile are reported as `unresolved`, never as team members.
  const concerns = detectConcerns(query, rules.concerns);
  const team = [];
  const unresolved = [];
  const readonly = (id) => org.agents.find((x) => x.id === id)?.meta.readonly === true;
  const join_ = (agent, source, why) => {
    const a = org.assigneeOf(agent);
    if (!a?.assignee) {
      if (!unresolved.some((u) => u.agent === agent)) unresolved.push({ agent, why });
      return;
    }
    const prev = team.find((m) => m.assignee === a.assignee);
    if (prev) {
      if (prev.agent !== agent && !prev.covers.includes(agent)) prev.covers.push(agent);
      return;
    }
    team.push({ ...a, source, why, readonly: readonly(a.assignee), covers: a.agent === a.assignee ? [] : [a.agent] });
  };
  for (const a of sequenceActors(wfText)) join_(a, 'workflow', `workflow ${workflow}`);
  for (const c of concerns) for (const a of c.agents) join_(a, 'concern', `${c.id}: ${c.reason} (${c.matched.join(', ')})`);
  return {
    request,
    expanded: query === request ? null : query,
    profile: org.name,
    workflow,
    workflowCandidates: workflows.map((w) => ({ id: w.path, score: w.score })),
    lead: firstActor ? org.assigneeOf(firstActor) : null,
    concerns: concerns.map((c) => ({ id: c.id, matched: c.matched })),
    team,
    unresolved,
    agents,
  };
}
