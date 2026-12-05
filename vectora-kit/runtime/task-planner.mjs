// Task planner: workflow → executable plan. Parses the workflow's "Sequence" table (actor, action, output,
// gate, parallel group), resolves every agent actor to an assignee in the active profile (agent or fallback),
// marks human steps, and groups consecutive steps with the same parallel letter into stages.
import { section } from '../scripts/lib/org.mjs';
import { loadWorkflows, resolveProfile } from './router.mjs';

const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());

export function parseSequence(text) {
  const rows = section(text, 'Sequence').split('\n').filter((l) => /^\|\s*\d+/.test(l));
  return rows.map((row) => {
    const [num, actor, action, output, gate] = cells(row);
    const m = num.match(/^(\d+)(?:\s*\((\w)\))?/);
    const agents = [...actor.matchAll(/`([a-z0-9-]+)`/g)].map((x) => x[1]);
    return {
      n: Number(m[1]),
      group: m[2] ?? null,
      actorText: actor.replace(/`/g, ''),
      agents,
      human: agents.length === 0,
      action,
      output,
      gate: gate === '—' ? null : gate,
    };
  });
}

export function plan(root, workflowId, request, { profile } = {}) {
  const workflow = loadWorkflows(root).find((w) => w.id === workflowId);
  if (!workflow) throw new Error(`workflow "${workflowId}" not found in workflows/`);
  const org = resolveProfile(root, profile);
  let stage = 0;
  let prevGroup;
  const steps = parseSequence(workflow.text).map((s) => {
    if (!(s.group && s.group === prevGroup)) stage++;
    prevGroup = s.group;
    const assignees = s.agents.map((a) => org.assigneeOf(a) ?? { agent: a, assignee: null, via: 'unknown' });
    return {
      ...s,
      stage,
      assignees,
      needsHuman: s.human || /human|merge decision|go\/no-go|approves|decides/i.test(s.gate ?? ''),
      status: 'pending',
      attempts: 0,
    };
  });
  const unresolved = steps.flatMap((s) => s.assignees.filter((a) => !a.assignee).map((a) => `${s.n}: ${a.agent}`));
  return { workflow: workflowId, title: workflow.title, request, profile: org.name, createdAt: new Date().toISOString(), steps, unresolved };
}

export function renderTaskCard(p, step, pm = 'npm') {
  const owner = step.human ? `human (${step.actorText})` : step.assignees.map((a) => `\`${a.assignee}\`${a.via === 'fallback' ? ` (fallback for \`${a.agent}\`)` : ''}`).join(' + ');
  return `# ${p.workflow}-${step.n}. ${step.action}

State: READY
Owner (agent): ${owner}. Responsible human: <role>.
Input: ${p.request}
Workflow: workflows/${p.workflow}.md, step ${step.n}${step.group ? ` (parallel group ${step.group})` : ''}

## Allowed files
- <paths — set by delivery-manager; parallel steps must not overlap>

## Done when
- ${step.output} is produced and handed off.
${step.gate ? `- Gate passed: ${step.gate}.\n` : ''}
## Checks
- ${pm} run check

## Independent review
code-reviewer; security-reviewer when access, secrets, trust boundaries or invariants change.
`;
}
