// Reviewer selection: changed files → independent reviewers. Rules live in policies/review-routing.json;
// `code-reviewer` is always included. Each reviewer is resolved to the active profile (agent or fallback); a fallback
// that would hand the review to an editing agent goes to `code-reviewer` instead, so authors never review themselves.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveProfile } from './router.mjs';

export function loadRules(root) {
  return JSON.parse(readFileSync(join(root, 'policies', 'review-routing.json'), 'utf8'));
}

export function selectReviewers(root, files, { profile } = {}) {
  const { always, rules } = loadRules(root);
  const org = resolveProfile(root, profile);
  const picked = new Map(always.map((r) => [r, ['every change']]));
  for (const rule of rules) {
    const re = new RegExp(rule.pattern, 'i');
    const hits = files.filter((f) => re.test(f.replace(/\\/g, '/')));
    if (!hits.length) continue;
    for (const r of rule.reviewers) picked.set(r, [...(picked.get(r) ?? []), `${rule.reason}: ${hits.slice(0, 3).join(', ')}${hits.length > 3 ? '…' : ''}`]);
  }
  // Several specialists may fall back to the same agent: merge them so each session reviews once.
  // A reviewer must not be an author: when a specialist reviewer falls back to an editing agent (an implementer),
  // the independent `code-reviewer` session covers it instead.
  const readonly = (id) => org.agents.find((x) => x.id === id)?.meta.readonly === true;
  const byAssignee = new Map();
  for (const [reviewer, reasons] of picked) {
    let a = org.assigneeOf(reviewer) ?? { agent: reviewer, assignee: null, via: 'unknown' };
    // ...and a reviewer with no agent in the profile is covered by it too, so no review is left without a session.
    const uncovered = !a.assignee || (a.via === 'fallback' && !readonly(a.assignee));
    if (uncovered && org.active.has('code-reviewer')) a = { agent: a.agent, assignee: 'code-reviewer', via: 'fallback' };
    const k = a.assignee ?? reviewer;
    const prev = byAssignee.get(k);
    if (prev) {
      prev.reasons.push(...reasons);
      if (a.via === 'fallback') prev.covers.push(a.agent);
    } else byAssignee.set(k, { ...a, reasons: [...reasons], covers: a.via === 'fallback' ? [a.agent] : [] });
  }
  return [...byAssignee.values()];
}
