// Quality gate runner. The single source of gates is policies/quality-gates.json (explained in policies/quality-gates.md).
// Command gates run `<package manager> run <command>` (scripts/lib/package-manager.mjs); manual gates are listed with the evidence they require; gates with
// command=null are reported as NOT CONFIGURED (they fail only with --strict).
// Usage: npm run gates -- [--stage pre-merge|pre-release] [--strict] [--list] [--json]
// `npm run check` = the pre-merge stage.
import { findRoot, kitPath } from './lib/layout.mjs';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadProjectConfig } from './lib/org.mjs';
import { lockFile } from './lib/kit-files.mjs';
import { detectPackageManager, runScriptCommand } from './lib/package-manager.mjs';
import { cliArgs, isMain } from './lib/entry.mjs';

const root = findRoot(import.meta.dirname);

export function loadGates(file = join(root, 'policies', 'quality-gates.json')) {
  return JSON.parse(readFileSync(file, 'utf8')).gates;
}

// Gates marked frameworkOnly (e.g. the framework's own script tests) run only in the framework source repository,
// not in projects where Vectora Kit is installed (vectora-kit/lock.json present).
export function selectGates(gates, stage, { installed = Boolean(lockFile(root)) } = {}) {
  const order = ['pre-merge', 'pre-release'];
  const upTo = order.indexOf(stage);
  if (upTo === -1) throw new Error(`unknown stage "${stage}"; known: ${order.join(', ')}`);
  return gates.filter((g) => order.indexOf(g.stage) <= upTo && !(installed && g.frameworkOnly));
}

export function runGates(gates, { strict = false, run = defaultRun } = {}) {
  const results = gates.map((g) => {
    if (g.kind === 'manual') return { ...g, status: 'MANUAL' };
    if (!g.command) return { ...g, status: 'NOT CONFIGURED' };
    const ok = run(g.command);
    return { ...g, status: ok ? 'PASS' : 'FAIL' };
  });
  const blocking = results.filter((r) => r.required && (r.status === 'FAIL' || (strict && r.status === 'NOT CONFIGURED')));
  return { results, ok: blocking.length === 0, blocking };
}

function defaultRun(command) {
  const pm = detectPackageManager(root);
  console.log(`\n▶ ${pm} run ${command}`);
  const r = spawnSync(runScriptCommand(pm, command), { cwd: root, stdio: 'inherit', shell: true });
  return r.status === 0;
}

function main(argv) {
  const opt = (k, d) => {
    const i = argv.indexOf(k);
    return i === -1 ? d : argv[i + 1];
  };
  const stage = opt('--stage', 'pre-merge');
  const gates = selectGates(loadGates(), stage);
  if (argv.includes('--list')) {
    for (const g of gates) console.log(`${g.stage.padEnd(12)} ${g.kind.padEnd(8)} ${g.required ? 'required' : 'optional'}  ${g.id} — ${g.command ?? g.evidence ?? 'not configured'}`);
    return 0;
  }
  const strict = argv.includes('--strict') || loadProjectConfig(root)?.quality?.strict === true;
  const { results, ok, blocking } = runGates(gates, { strict });
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ stage, ok, results }, null, 2));
  } else {
    console.log(`\nQuality gates — stage ${stage}`);
    for (const r of results) {
      const note = r.status === 'MANUAL' ? ` — evidence: ${r.evidence}` : r.status === 'NOT CONFIGURED' ? ' — configure in policies/quality-gates.json' : '';
      console.log(`  ${r.status.padEnd(15)} ${r.id}${r.required ? '' : ' (optional)'}${note}`);
    }
    console.log(ok ? '\ngates: no blocking failures (manual gates need evidence in the handoff or release record)' : `\ngates: blocked by ${blocking.map((b) => b.id).join(', ')}`);
  }
  return ok ? 0 : 1;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(cliArgs());
}
