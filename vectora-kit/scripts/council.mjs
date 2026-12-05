// Council tally: applies the consensus algorithm from docs/organization/debate-and-consensus.md
// to a directory of member position files and prints a Markdown consensus record (or JSON).
// Charters: policies/councils.json. The outcome is always a recommendation for a human.
//
// Usage:
//   npm run council -- tally <dir> --council <name> [--json] [--out <file>]
//   npm run council -- charters
// Exit code: 0 — tally produced (any outcome); 1 — invalid input.
import { findRoot, kitPath } from './lib/layout.mjs';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseFrontmatter } from './lib/org.mjs';
import { cliArgs, isMain } from './lib/entry.mjs';
import { detectPackageManager, scriptHint } from './lib/package-manager.mjs';

const root = findRoot(import.meta.dirname);
const VOTES = new Set(['approve', 'conditional', 'reject', 'abstain']);

export function loadCharters(file = join(root, 'policies', 'councils.json')) {
  return JSON.parse(readFileSync(file, 'utf8')).councils;
}

export function readPositions(dir) {
  const errors = [];
  const byMember = new Map();
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const parsed = parseFrontmatter(readFileSync(join(dir, name), 'utf8'));
    if (!parsed || !parsed.meta.member) continue; // briefs and notes in the same folder are ignored
    const { meta, body } = parsed;
    const p = {
      file: name,
      member: meta.member,
      round: Number(meta.round ?? 1),
      option: meta.option ? String(meta.option) : null,
      vote: String(meta.vote ?? ''),
      confidence: Number(meta.confidence),
      rationale: (body.match(/Rationale:\s*(.+)/)?.[1] ?? body.split('\n').find((l) => l.trim()) ?? '').trim(),
      conditions: (body.match(/Conditions:\s*(.+)/)?.[1] ?? '').trim(),
    };
    if (!VOTES.has(p.vote)) errors.push(`${name}: vote must be one of ${[...VOTES].join(', ')}`);
    if (p.vote !== 'abstain' && !(p.confidence >= 0 && p.confidence <= 1)) errors.push(`${name}: confidence must be a number from 0 to 1`);
    if (p.vote !== 'abstain' && !p.option) errors.push(`${name}: option is required unless abstaining`);
    const prev = byMember.get(p.member);
    if (!prev || p.round > prev.round) byMember.set(p.member, p);
  }
  return { positions: [...byMember.values()], errors };
}

export function tally(positions, charter) {
  const voting = positions.filter((p) => p.vote !== 'abstain');
  const result = {
    members: positions.length,
    voting: voting.length,
    quorum: charter.quorum,
    threshold: charter.threshold,
    options: {},
    leading: null,
    support: 0,
    outcome: null,
    vetoes: [],
    conditions: [],
    dissent: [],
  };
  if (voting.length < charter.quorum) {
    result.outcome = 'NO_QUORUM';
    return result;
  }
  for (const p of voting) result.options[p.option] = round((result.options[p.option] ?? 0) + p.confidence);
  result.leading = Object.entries(result.options).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  const total = voting.reduce((s, p) => s + p.confidence, 0);
  let support = 0;
  for (const p of voting) {
    const backs = p.option === result.leading && (p.vote === 'approve' || p.vote === 'conditional');
    if (backs) {
      support += p.confidence;
      if (p.vote === 'conditional' && p.conditions) result.conditions.push({ member: p.member, conditions: p.conditions });
    } else {
      result.dissent.push({ member: p.member, option: p.option, vote: p.vote, rationale: p.rationale });
    }
    if (p.vote === 'reject' && (charter.veto ?? []).includes(p.member)) result.vetoes.push(p.member);
  }
  result.support = total > 0 ? round(support / total) : 0;
  if (result.vetoes.length) result.outcome = 'VETOED';
  else result.outcome = result.support >= charter.threshold ? 'CONSENSUS' : 'NO_CONSENSUS';
  return result;
}

function round(n) {
  return Math.round(n * 100) / 100;
}

const RECOMMENDATION = {
  CONSENSUS: 'Recommend the leading option, with the listed conditions.',
  NO_CONSENSUS: 'No consensus: recommend a time-boxed spike, more evidence, or human arbitration between the leading option and the dissent.',
  VETOED: 'Vetoed: the recommendation is blocked; the veto and its rationale go to the human owner as is.',
  NO_QUORUM: 'No quorum: no recommendation. Convene missing members or their fallbacks.',
};

export function record(name, charter, r, positions) {
  const lines = [
    `# Council record: ${name}`,
    '',
    `Outcome: **${r.outcome}** · support ${r.support} (threshold ${r.threshold}) · voting ${r.voting}/${r.members} (quorum ${r.quorum})`,
    '',
    `Recommendation: ${RECOMMENDATION[r.outcome]}`,
    '',
    '## Positions',
    '',
    '| Member | Option | Vote | Confidence | Rationale |',
    '| --- | --- | --- | ---: | --- |',
    ...positions.map((p) => `| \`${p.member}\` | ${p.option ?? '—'} | ${p.vote} | ${Number.isFinite(p.confidence) ? p.confidence : '—'} | ${p.rationale.replace(/\|/g, '\\|')} |`),
    '',
    '## Option weights',
    '',
    ...(Object.keys(r.options).length ? Object.entries(r.options).map(([o, w]) => `- ${o}: ${w}${o === r.leading ? ' (leading)' : ''}`) : ['- none']),
    '',
    '## Conditions',
    '',
    ...(r.conditions.length ? r.conditions.map((c) => `- \`${c.member}\`: ${c.conditions}`) : ['- none']),
    '',
    '## Vetoes',
    '',
    ...(r.vetoes.length ? r.vetoes.map((m) => `- \`${m}\``) : ['- none']),
    '',
    '## Dissent',
    '',
    ...(r.dissent.length ? r.dissent.map((d) => `- \`${d.member}\` (${d.vote}, option ${d.option ?? '—'}): ${d.rationale}`) : ['- none']),
    '',
    '## Human decision',
    '',
    `Approver: ${charter.approver}. Decision: ____ (approve / amend / reject). Date: ____.`,
    '',
  ];
  return lines.join('\n');
}

function main(argv) {
  const [cmd, dir] = argv;
  const opt = (k) => {
    const i = argv.indexOf(k);
    return i === -1 ? null : argv[i + 1];
  };
  const charters = loadCharters();
  if (cmd === 'charters') {
    for (const [n, c] of Object.entries(charters)) console.log(`${n}: quorum ${c.quorum}, threshold ${c.threshold}, veto ${c.veto.join(', ') || '—'}`);
    return 0;
  }
  if (cmd !== 'tally' || !dir) {
    console.error(`Usage: ${scriptHint(detectPackageManager(root), 'council', 'tally <dir> --council <name> [--json] [--out <file>]')}`);
    return 1;
  }
  const name = opt('--council');
  const charter = charters[name];
  if (!charter) {
    console.error(`Unknown council "${name}". Known: ${Object.keys(charters).join(', ')}`);
    return 1;
  }
  if (!existsSync(dir)) {
    console.error(`Directory not found: ${dir}`);
    return 1;
  }
  const { positions, errors } = readPositions(dir);
  if (errors.length) {
    for (const e of errors) console.error(`council: ${e}`);
    return 1;
  }
  const r = tally(positions, charter);
  const out = argv.includes('--json') ? JSON.stringify({ council: name, ...r }, null, 2) : record(name, charter, r, positions);
  const file = opt('--out');
  if (file) writeFileSync(file, `${out}\n`);
  else console.log(out);
  return 0;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(cliArgs());
}
