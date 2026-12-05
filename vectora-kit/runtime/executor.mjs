// Executor: run state and dispatch. The LLM work itself happens in Claude Code or Codex sessions (ADR 0007);
// the executor decides what can run now, prepares each step's delegation (task card + context pack + prompt),
// and records progress in .runs/<run-id>/run.json so long tasks survive restarts.
// Step states: pending → in_progress → done | waiting_approval → done; failures retry up to 3 times, then blocked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kitPath } from '../scripts/lib/layout.mjs';
import { loadContext, renderContext } from './memory-loader.mjs';
import { renderTaskCard } from './task-planner.mjs';
import { checkHandoff } from './evaluator.mjs';
import { detectPackageManager, scriptHint } from '../scripts/lib/package-manager.mjs';

export const MAX_ATTEMPTS = 3;

const runsDir = (root, dir) => dir ?? join(root, '.runs');
const runFile = (root, id, dir) => join(runsDir(root, dir), id, 'run.json');

export function startRun(root, plan, { dir, id } = {}) {
  const runId = id ?? `${plan.workflow}-${plan.createdAt.replace(/[-:T]/g, '').slice(0, 14)}`;
  const run = { id: runId, ...plan, log: [{ at: plan.createdAt, event: 'started' }] };
  mkdirSync(join(runsDir(root, dir), runId), { recursive: true });
  save(root, run, dir);
  return run;
}

export function loadRun(root, id, { dir } = {}) {
  const f = runFile(root, id, dir);
  if (!existsSync(f)) throw new Error(`run "${id}" not found`);
  return JSON.parse(readFileSync(f, 'utf8'));
}

function save(root, run, dir) {
  writeFileSync(runFile(root, run.id, dir), `${JSON.stringify(run, null, 2)}\n`);
}

// Steps that may start now: the earliest stage that is not finished; all its pending steps run in parallel.
export function nextSteps(run) {
  const open = run.steps.filter((s) => s.status !== 'done');
  if (!open.length) return [];
  const stage = Math.min(...open.map((s) => s.stage));
  return run.steps.filter((s) => s.stage === stage && s.status === 'pending');
}

export function runStatus(run) {
  const counts = {};
  for (const s of run.steps) counts[s.status] = (counts[s.status] ?? 0) + 1;
  const blocked = run.steps.filter((s) => s.status === 'blocked' || s.status === 'waiting_approval');
  return { id: run.id, workflow: run.workflow, profile: run.profile, counts, done: run.steps.every((s) => s.status === 'done'), next: nextSteps(run).map((s) => s.n), attention: blocked.map((s) => ({ n: s.n, status: s.status, action: s.action })) };
}

export function dispatch(root, id, n, { dir } = {}) {
  const run = loadRun(root, id, { dir });
  const step = run.steps.find((s) => s.n === Number(n));
  if (!step) throw new Error(`step ${n} not found`);
  if (step.status !== 'pending') throw new Error(`step ${n} is ${step.status}`);
  if (!nextSteps(run).some((s) => s.n === step.n)) throw new Error(`step ${n} is not runnable yet: finish stage ${nextSteps(run)[0]?.stage ?? '—'} first`);
  const pm = detectPackageManager(root);
  const completeCmd = scriptHint(pm, 'org', `complete ${id} ${n} --handoff <file>`);
  const card = renderTaskCard(run, step, pm);
  const parts = [card];
  const specialists = (run.specialists ?? []).filter((m) => m.assignee);
  if (specialists.length) {
    const line = (m) => `- \`${m.assignee}\`${m.covers?.length ? ` (also for ${m.covers.map((c) => `\`${c}\``).join(', ')})` : ''} — ${m.why}`;
    const editing = specialists.filter((m) => !m.readonly);
    const reviewers = specialists.filter((m) => m.readonly);
    const blocks = ['\n## Specialists for this request\n\nThe request touches zones outside this workflow\'s actors.'];
    if (editing.length) blocks.push(`Consult them, or hand them a step, when this step touches their zone:\n\n${editing.map(line).join('\n')}`);
    // Read-only agents review; they never take an authoring step (author ≠ reviewer).
    if (reviewers.length) blocks.push(`Independent reviewers to come — leave their zone reviewable, do not hand them authoring work:\n\n${reviewers.map(line).join('\n')}`);
    parts.push(`${blocks.join('\n\n')}\n`);
  }
  if (step.human) {
    parts.push(`\n## Human action required\n\n${step.actorText}: ${step.action}. Record the outcome with \`${completeCmd}\` or \`approve\`.\n`);
  } else {
    for (const a of step.assignees) {
      const pack = loadContext(root, a.assignee, `${run.request} ${step.action} ${step.output}`);
      parts.push(`\n## Delegation to \`${a.assignee}\`\n\nStart a separate session with this agent (Claude Code: the \`${a.assignee}\` subagent; Codex: the \`${a.assignee}\` agent) and give it this card.\n\n${renderContext(pack)}\n\nFinish with a handoff report (${kitPath(root, 'templates/handoff-report.md')}); then: \`${completeCmd}\`.\n`);
    }
  }
  const promptPath = join(runsDir(root, dir), id, `step-${n}.md`);
  writeFileSync(promptPath, parts.join(''));
  step.status = 'in_progress';
  step.attempts += 1;
  run.log.push({ at: new Date().toISOString(), event: 'dispatched', step: step.n, attempt: step.attempts });
  save(root, run, dir);
  return { step, promptPath, text: parts.join('') };
}

export function complete(root, id, n, { dir, handoff } = {}) {
  const run = loadRun(root, id, { dir });
  const step = run.steps.find((s) => s.n === Number(n));
  if (!step) throw new Error(`step ${n} not found`);
  if (step.status !== 'in_progress') throw new Error(`step ${n} is ${step.status}, not in_progress`);
  let check = null;
  if (!step.human) {
    if (!handoff || !existsSync(handoff)) throw new Error('agent steps need --handoff <file> with the handoff report');
    check = checkHandoff(readFileSync(handoff, 'utf8'));
    if (!check.ok) return { step, check, accepted: false };
  }
  step.handoff = handoff ?? null;
  step.status = step.needsHuman ? 'waiting_approval' : 'done';
  run.log.push({ at: new Date().toISOString(), event: step.status === 'done' ? 'completed' : 'awaiting approval', step: step.n });
  save(root, run, dir);
  return { step, check, accepted: true };
}

export function approve(root, id, n, { dir, by = 'human' } = {}) {
  const run = loadRun(root, id, { dir });
  const step = run.steps.find((s) => s.n === Number(n));
  if (!step || step.status !== 'waiting_approval') throw new Error(`step ${n} is not waiting for approval`);
  step.status = 'done';
  run.log.push({ at: new Date().toISOString(), event: 'approved', step: step.n, by });
  save(root, run, dir);
  return step;
}

export function fail(root, id, n, { dir, reason = '' } = {}) {
  const run = loadRun(root, id, { dir });
  const step = run.steps.find((s) => s.n === Number(n));
  if (!step) throw new Error(`step ${n} not found`);
  step.status = step.attempts >= MAX_ATTEMPTS ? 'blocked' : 'pending';
  run.log.push({ at: new Date().toISOString(), event: step.status === 'blocked' ? 'blocked — escalate to the owner' : 'failed, will retry', step: step.n, reason });
  save(root, run, dir);
  return step;
}
