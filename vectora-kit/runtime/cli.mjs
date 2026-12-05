// Runtime CLI: npm run org -- <command>. Pipeline: Task → route → plan → (context + skills) → dispatch → complete → review → evaluate.
//   route "<request>" [--profile p] [--json]          workflow, lead and team for a request
//   context <agent> "<task>" [--budget 24000] [--json] context pack and selected skills
//   plan <workflow> "<request>" [--run] [--json]      plan from the workflow; --run starts a run in .runs/
//   start "<request>" [--workflow w]                  route + plan + start a run in one step
//   next <run-id> | status <run-id>                   runnable steps / run state
//   dispatch <run-id> <step>                          prepare the step: task card, context pack, delegation (.runs/<id>/step-N.md)
//   complete <run-id> <step> --handoff <file>         accept a handoff (validated); human-gated steps wait for approval
//   approve <run-id> <step> | fail <run-id> <step> [--reason text]
//   review [--base main] [--files a,b]                reviewers for changed files
//   evaluate handoff <file> [--card <file>] | evaluate case <case.md> <result.md> | evaluate quality <suite.md> <id> <answer.md>
import { findRoot, kitPath } from '../scripts/lib/layout.mjs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { outsideSpecialists, route } from './router.mjs';
import { loadContext, renderContext } from './memory-loader.mjs';
import { plan } from './task-planner.mjs';
import { approve, complete, dispatch, fail, loadRun, nextSteps, runStatus, startRun } from './executor.mjs';
import { selectReviewers } from './reviewer.mjs';
import { checkHandoff, parseQualitySuite, scoreAnswer, scoreFiles } from './evaluator.mjs';
import { readFileSync } from 'node:fs';
import { cliArgs } from '../scripts/lib/entry.mjs';
import { detectPackageManager, scriptHint } from '../scripts/lib/package-manager.mjs';

const root = findRoot(import.meta.dirname);
const argv = cliArgs();
const org = (args) => scriptHint(detectPackageManager(root), 'org', args);
const flags = new Set(['--profile', '--budget', '--workflow', '--handoff', '--reason', '--base', '--files', '--card', '--dir']);
const opt = (k) => {
  const i = argv.indexOf(k);
  return i === -1 ? undefined : argv[i + 1];
};
const pos = argv.filter((a, i) => !a.startsWith('--') && !flags.has(argv[i - 1]));
const json = argv.includes('--json');
const out = (data, text) => console.log(json ? JSON.stringify(data, null, 2) : text);
const dir = opt('--dir');
const profile = opt('--profile');

function showPlan(p) {
  return [`Plan: ${p.title} (${p.workflow}), profile "${p.profile}"`, ...p.steps.map((s) => `  stage ${s.stage}${s.group ? ` [${s.group}]` : ''}  ${String(s.n).padStart(2)}. ${s.action} — ${s.human ? `human: ${s.actorText}` : s.assignees.map((a) => `${a.assignee ?? '?'}${a.via === 'fallback' ? ` (for ${a.agent})` : ''}`).join(' + ')}${s.needsHuman ? '  ⏸ human gate' : ''}`), ...(p.unresolved.length ? [`Unresolved actors: ${p.unresolved.join(', ')}`] : [])].join('\n');
}

function showTeam(team) {
  return team.length ? team.map((m) => `  ${m.assignee}${m.covers?.length ? ` (also for ${m.covers.join(', ')})` : ''}${m.readonly ? ' [read-only]' : ''} — ${m.why}`) : ['  —'];
}

const commands = {
  route() {
    const r = route(root, pos[1], { profile });
    out(r, [`Workflow: ${r.workflow ?? 'none matched'}  (candidates: ${r.workflowCandidates.map((w) => `${w.id} ${w.score}`).join(', ')})`, `Lead: ${r.lead ? `${r.lead.assignee}${r.lead.via === 'fallback' ? ` (for ${r.lead.agent})` : ''}` : '—'}`, ...(r.expanded ? [`Expanded: ${r.expanded}`] : []), 'Team:', ...showTeam(r.team), ...(r.unresolved.length ? [`Unresolved (no agent in profile "${r.profile}"): ${r.unresolved.map((u) => u.agent).join(', ')}`] : []), 'Related agents (by wording):', ...r.agents.map((a) => `  ${a.score.toFixed(2).padStart(6)}  ${a.agent}${a.via === 'fallback' ? ` → ${a.assignee} (fallback)` : a.via === 'inactive' ? ' (inactive, no fallback)' : ''}`)].join('\n'));
  },
  context() {
    const pack = loadContext(root, pos[1], pos[2] ?? '', { budgetTokens: Number(opt('--budget') ?? 24000) });
    out(pack, renderContext(pack));
  },
  plan() {
    const p = plan(root, pos[1], pos[2] ?? '', { profile });
    if (argv.includes('--run')) {
      const run = startRun(root, p, { dir });
      return out(run, `${showPlan(p)}\n\nRun started: ${run.id}. Next: ${org(`next ${run.id}`)}`);
    }
    out(p, showPlan(p));
  },
  start() {
    const r = route(root, pos[1], { profile });
    const wf = opt('--workflow') ?? r.workflow;
    if (!wf) throw new Error('no workflow matched; pass --workflow <id>');
    const p = plan(root, wf, pos[1], { profile });
    // Concern specialists that are not actors of the plan travel with the run and appear on every dispatched card.
    p.specialists = outsideSpecialists(r.team, p.steps);
    const run = startRun(root, p, { dir });
    const extra = p.specialists.length ? `\n\nSpecialists for this request (consult on the steps in their zone):\n${showTeam(p.specialists).join('\n')}` : '';
    out(run, `${showPlan(run)}${extra}\n\nRun started: ${run.id}. Next: ${org(`next ${run.id}`)}`);
  },
  next() {
    const run = loadRun(root, pos[1], { dir });
    const steps = nextSteps(run);
    out(steps, steps.length ? steps.map((s) => `${s.n}. ${s.action} — ${s.human ? 'human' : s.assignees.map((a) => a.assignee).join(' + ')}  → ${org(`dispatch ${run.id} ${s.n}`)}`).join('\n') : runStatus(run).done ? 'Run complete.' : 'Nothing runnable: steps are in progress, waiting for approval or blocked (see status).');
  },
  status() {
    const s = runStatus(loadRun(root, pos[1], { dir }));
    out(s, `${s.id}: ${Object.entries(s.counts).map(([k, v]) => `${k} ${v}`).join(', ')}${s.attention.length ? `\nNeeds attention: ${s.attention.map((a) => `${a.n} (${a.status})`).join(', ')}` : ''}`);
  },
  dispatch() {
    const r = dispatch(root, pos[1], pos[2], { dir });
    out({ step: r.step.n, promptPath: r.promptPath }, `${r.text}\n(saved to ${r.promptPath})`);
  },
  complete() {
    const r = complete(root, pos[1], pos[2], { dir, handoff: opt('--handoff') });
    if (!r.accepted) {
      out(r, `Handoff rejected — missing: ${r.check.missing.join(', ')}`);
      process.exitCode = 1;
      return;
    }
    out(r, `Step ${r.step.n}: ${r.step.status}`);
  },
  approve() {
    const s = approve(root, pos[1], pos[2], { dir });
    out(s, `Step ${s.n}: approved`);
  },
  fail() {
    const s = fail(root, pos[1], pos[2], { dir, reason: opt('--reason') ?? '' });
    out(s, `Step ${s.n}: ${s.status}${s.status === 'blocked' ? ' — retry limit reached, escalate to the owner' : ''}`);
  },
  review() {
    const files = opt('--files')
      ? opt('--files').split(',')
      : spawnSync('git', ['diff', '--name-only', `${opt('--base') ?? 'main'}...HEAD`], { cwd: root, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    const reviewers = selectReviewers(root, files, { profile });
    out(reviewers, `Changed files: ${files.length}\n${reviewers.map((r) => `  ${r.assignee ?? r.agent}${r.covers.length ? ` (covers ${r.covers.join(', ')})` : ''} — ${r.reasons.join('; ')}`).join('\n')}`);
  },
  evaluate() {
    if (pos[1] === 'handoff') {
      const r = checkHandoff(readFileSync(pos[2], 'utf8'), opt('--card') ? readFileSync(opt('--card'), 'utf8') : null);
      out(r, r.ok ? 'Handoff OK' : `Handoff incomplete — missing fields: ${r.missing.join(', ') || '—'}; criteria not addressed: ${r.uncovered.join(' | ') || '—'}`);
      if (!r.ok) process.exitCode = 1;
    } else if (pos[1] === 'case') {
      const r = scoreFiles(pos[2], pos[3]);
      out(r, `${r.case} (${r.agent}): ${r.score}/${r.max} (${r.ratio})\n${r.items.map((i) => `  [${i.met ? 'x' : ' '}] ${i.item} (${i.points})`).join('\n')}`);
    } else if (pos[1] === 'quality') {
      const sc = parseQualitySuite(readFileSync(pos[2], 'utf8')).find((s) => s.id === pos[3]);
      if (!sc) throw new Error(`scenario ${pos[3]} not found in ${pos[2]}`);
      const r = scoreAnswer(sc, readFileSync(pos[4], 'utf8'));
      out(r, `${r.id}: ${r.score}/${r.max} (${r.ratio})${r.missing.length ? `
Missing: ${r.missing.join(', ')}` : ''}${r.redFlags.length ? `
Red flags: ${r.redFlags.join(', ')}` : ''}`);
    } else throw new Error('evaluate handoff <file> [--card <file>] | case <case.md> <result.md> | quality <suite.md> <id> <answer.md>');
  },
};

function run() {
  const cmd = commands[pos[0]];
  if (!cmd) throw new Error(`Usage: ${org(`<${Object.keys(commands).join('|')}> …`)} (see runtime/README.md)`);
  cmd();
}

try {
  run();
} catch (e) {
  console.error(`org: ${e.message}`);
  process.exitCode = 1;
}
