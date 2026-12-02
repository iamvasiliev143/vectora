/**
 * Retrieval metrics for the golden set (VX-ADR-14). `relevant` maps a chunk id to its grade:
 * 2 = answers the query, 1 = related. Recall and MRR count any grade > 0; nDCG uses the grades.
 */
export type Judgements = ReadonlyMap<string, number>;

export function recallAt(
  ranked: readonly string[],
  relevant: Judgements,
  k: number,
): number {
  const wanted = [...relevant].filter(([, g]) => g > 0).map(([id]) => id);
  if (wanted.length === 0) return 0;
  const top = new Set(ranked.slice(0, k));
  return wanted.filter((id) => top.has(id)).length / wanted.length;
}

export function reciprocalRankAt(
  ranked: readonly string[],
  relevant: Judgements,
  k: number,
): number {
  const index = ranked
    .slice(0, k)
    .findIndex((id) => (relevant.get(id) ?? 0) > 0);
  return index === -1 ? 0 : 1 / (index + 1);
}

function dcg(grades: readonly number[]): number {
  return grades.reduce(
    (sum, grade, i) => sum + (2 ** grade - 1) / Math.log2(i + 2),
    0,
  );
}

export function ndcgAt(
  ranked: readonly string[],
  relevant: Judgements,
  k: number,
): number {
  const ideal = dcg(
    [...relevant.values()]
      .filter((g) => g > 0)
      .sort((a, b) => b - a)
      .slice(0, k),
  );
  if (ideal === 0) return 0;
  return dcg(ranked.slice(0, k).map((id) => relevant.get(id) ?? 0)) / ideal;
}

export interface QueryMetrics {
  recall5: number;
  recall10: number;
  mrr10: number;
  ndcg10: number;
}

export function queryMetrics(
  ranked: readonly string[],
  relevant: Judgements,
): QueryMetrics {
  return {
    recall5: recallAt(ranked, relevant, 5),
    recall10: recallAt(ranked, relevant, 10),
    mrr10: reciprocalRankAt(ranked, relevant, 10),
    ndcg10: ndcgAt(ranked, relevant, 10),
  };
}

export function meanMetrics(all: readonly QueryMetrics[]): QueryMetrics {
  const n = all.length || 1;
  const sum = (pick: (m: QueryMetrics) => number) =>
    all.reduce((s, m) => s + pick(m), 0) / n;
  return {
    recall5: sum((m) => m.recall5),
    recall10: sum((m) => m.recall10),
    mrr10: sum((m) => m.mrr10),
    ndcg10: sum((m) => m.ndcg10),
  };
}

/**
 * Reciprocal Rank Fusion (Cormack et al., 2009): score = Σ w / (k + rank). Needs no score
 * calibration between FTS and vector search; k = 60 is the usual constant. `weights` (one per
 * list, default 1) let a weaker retriever count less.
 */
export function reciprocalRankFusion(
  lists: readonly (readonly string[])[],
  k = 60,
  weights: readonly number[] = [],
): string[] {
  const scores = new Map<string, number>();
  lists.forEach((list, l) => {
    const weight = weights[l] ?? 1;
    list.forEach((id, i) => {
      scores.set(id, (scores.get(id) ?? 0) + weight / (k + i + 1));
    });
  });
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}

/** Dot product; equals the cosine for unit vectors. */
export function dotProduct(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += (a[i] ?? 0) * (b[i] ?? 0);
  return dot;
}

/** Exact cosine ranking over normalized vectors (dot product). */
export function rankByCosine(
  query: Float32Array,
  documents: ReadonlyMap<string, Float32Array>,
): string[] {
  const scored: [string, number][] = [];
  for (const [id, vector] of documents) {
    scored.push([id, dotProduct(vector, query)]);
  }
  return scored
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}

/** Nearest-rank percentile of a sample, e.g. 0.95 for p95. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil(p * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] ?? Number.NaN;
}
