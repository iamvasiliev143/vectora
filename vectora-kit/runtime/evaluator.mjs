// Evaluator: checks a handoff report against the handoff template and, optionally, the task card's criteria;
// scores eval results against a case's rubric (evals/README.md). Deterministic checks — they gate obvious gaps,
// they do not judge quality (that is the reviewer's and ai-evaluator's job).
import { readFileSync } from 'node:fs';
import { parseFrontmatter, section } from '../scripts/lib/org.mjs';
import { tokenize } from '../scripts/brain.mjs';

export const HANDOFF_FIELDS = ['Result', 'Changed files', 'Evidence', 'Limitations', 'Open questions', 'Next owner'];

export function checkHandoff(text, cardText = null) {
  const missing = HANDOFF_FIELDS.filter((f) => !new RegExp(`(^|\\n)\\s*(?:[#*|-]+\\s*)?\\**${f}`, 'i').test(text));
  const uncovered = [];
  if (cardText) {
    const criteria = section(cardText.replace(/\r\n/g, '\n'), 'Done when')
      .split('\n')
      .filter((l) => l.trim().startsWith('- '))
      .map((l) => l.trim().slice(2));
    const have = new Set(tokenize(text));
    for (const c of criteria) {
      const toks = [...new Set(tokenize(c))];
      const share = toks.length ? toks.filter((t) => have.has(t)).length / toks.length : 1;
      if (share < 0.5) uncovered.push(c);
    }
  }
  return { ok: missing.length === 0 && uncovered.length === 0, missing, uncovered };
}

// Rubric items look like "- Item text (2)" or "- Item text (3×2)"; results mark them "- [x] Item text".
const points = (line) => {
  const m = line.match(/\((\d+)(?:\s*[×x]\s*(\d+))?\)\s*$/);
  return m ? Number(m[1]) * Number(m[2] ?? 1) : 1;
};
const key = (line) => line.replace(/^\s*-\s*(\[[ xX]\]\s*)?/, '').replace(/\([^)]*\)\s*$/, '').trim().toLowerCase();

export function scoreCase(caseText, resultText) {
  const c = parseFrontmatter(caseText);
  const rubric = section(c.body, 'Rubric').split('\n').filter((l) => /^\s*-\s/.test(l));
  const checked = new Set(resultText.split('\n').filter((l) => /^\s*-\s*\[[xX]\]/.test(l)).map(key));
  const items = rubric.map((l) => ({ item: key(l), points: points(l), met: checked.has(key(l)) }));
  const max = items.reduce((s, i) => s + i.points, 0);
  const score = items.filter((i) => i.met).reduce((s, i) => s + i.points, 0);
  return { case: c.meta.id, agent: c.meta.agent, score, max, ratio: max ? Math.round((score / max) * 100) / 100 : 0, items };
}

export function scoreFiles(casePath, resultPath) {
  return scoreCase(readFileSync(casePath, 'utf8'), readFileSync(resultPath, 'utf8'));
}

// Agent-quality suites (evals/agent-quality/*.md): scenarios with expected concepts and red flags.
// A concept is met when any of its "|"-separated phrasings appears in the answer; a red flag costs one point.
// This measures coverage of essential concepts, not their correctness — reviewers and rubrics judge the latter.
export function parseQualitySuite(text) {
  const t = text.replace(/\r\n/g, '\n');
  return t
    .split(/\n(?=## [A-Z]+-\d+)/)
    .filter((b) => /^## [A-Z]+-\d+/.test(b))
    .map((block) => {
      const head = block.match(/^## ([A-Z]+-\d+):\s*(.+)$/m);
      const list = (label) => {
        const m = block.match(new RegExp(String.raw`\*\*${label}:\*\*\n((?:- .+\n?)+)`));
        return m ? m[1].trim().split('\n').map((l) => l.replace(/^- /, '').split('|').map((p) => p.trim().toLowerCase()).filter(Boolean)) : [];
      };
      return {
        id: head[1],
        title: head[2].trim(),
        agents: (block.match(/^\*\*Agents:\*\*\s*(.+)$/m)?.[1] ?? '').match(/`([a-z0-9-]+)`/g)?.map((a) => a.slice(1, -1)) ?? [],
        input: (block.match(/^\*\*Input:\*\*\s*(.+)$/m)?.[1] ?? '').trim(),
        expected: list('Expected'),
        redFlags: list('Red flags'),
      };
    });
}

export function scoreAnswer(scenario, answer) {
  const a = answer.toLowerCase();
  const has = (phrasings) => phrasings.some((p) => a.includes(p));
  // A red flag counts only when stated, not when rejected ("never store amounts as float").
  const NEG = /\b(never|not|don't|do not|avoid|must not|instead of|rather than|no)\b[^.\n]{0,30}$/;
  const asserted = (phrasings) =>
    phrasings.some((p) => {
      for (let i = a.indexOf(p); i !== -1; i = a.indexOf(p, i + 1)) if (!NEG.test(a.slice(Math.max(0, i - 40), i))) return true;
      return false;
    });
  const expected = scenario.expected.map((p) => ({ concept: p[0], met: has(p) }));
  const flags = scenario.redFlags.filter(asserted).map((p) => p[0]);
  const met = expected.filter((e) => e.met).length;
  const score = Math.max(0, met - flags.length);
  return { id: scenario.id, score, max: expected.length, ratio: expected.length ? Math.round((score / expected.length) * 100) / 100 : 0, missing: expected.filter((e) => !e.met).map((e) => e.concept), redFlags: flags };
}
