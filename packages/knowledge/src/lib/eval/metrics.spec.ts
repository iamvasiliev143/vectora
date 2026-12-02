import {
  meanMetrics,
  ndcgAt,
  percentile,
  queryMetrics,
  rankByCosine,
  recallAt,
  reciprocalRankAt,
  reciprocalRankFusion,
} from './metrics.js';

const relevant = new Map([
  ['a', 2],
  ['b', 1],
]);

describe('retrieval metrics', () => {
  it('recall@k counts relevant ids in the top k', () => {
    expect(recallAt(['x', 'a', 'y', 'b'], relevant, 2)).toBe(0.5);
    expect(recallAt(['x', 'a', 'y', 'b'], relevant, 4)).toBe(1);
    expect(recallAt([], relevant, 5)).toBe(0);
  });

  it('MRR@k is 1 / rank of the first relevant id', () => {
    expect(reciprocalRankAt(['x', 'y', 'b'], relevant, 10)).toBeCloseTo(1 / 3);
    expect(reciprocalRankAt(['x', 'y', 'b'], relevant, 2)).toBe(0);
  });

  it('nDCG@k is 1 for the ideal order and lower otherwise', () => {
    expect(ndcgAt(['a', 'b'], relevant, 10)).toBe(1);
    // Ideal DCG = 3 + 1/log2(3); this one: 1 + 3/log2(3).
    const ideal = 3 + 1 / Math.log2(3);
    expect(ndcgAt(['b', 'a'], relevant, 10)).toBeCloseTo(
      (1 + 3 / Math.log2(3)) / ideal,
    );
    expect(ndcgAt(['x'], relevant, 10)).toBe(0);
  });

  it('averages per-query metrics', () => {
    const m = meanMetrics([
      queryMetrics(['a', 'b'], relevant),
      queryMetrics(['x'], relevant),
    ]);
    expect(m).toEqual({ recall5: 0.5, recall10: 0.5, mrr10: 0.5, ndcg10: 0.5 });
  });
});

describe('reciprocalRankFusion', () => {
  it('rewards ids that rank well in both lists', () => {
    expect(
      reciprocalRankFusion([
        ['a', 'b', 'c'],
        ['c', 'a', 'd'],
      ]),
    ).toEqual(['a', 'c', 'b', 'd']);
  });

  it('lets a weaker list count less', () => {
    // FTS at half weight: its first place no longer beats the vector's first.
    expect(
      reciprocalRankFusion(
        [
          ['x', 'a'],
          ['a', 'y'],
        ],
        60,
        [0.5, 1],
      ),
    ).toEqual(['a', 'y', 'x']);
  });
});

describe('rankByCosine', () => {
  it('orders by dot product of unit vectors', () => {
    const docs = new Map([
      ['far', Float32Array.from([0, 1])],
      ['near', Float32Array.from([1, 0])],
    ]);
    expect(rankByCosine(Float32Array.from([0.9, 0.1]), docs)).toEqual([
      'near',
      'far',
    ]);
  });
});

describe('percentile', () => {
  it('uses the nearest rank', () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentile(values, 0.5)).toBe(50);
    expect(percentile(values, 0.95)).toBe(95);
    expect(percentile([7], 0.95)).toBe(7);
  });
});
