import { loadGoldenSet } from '../../testing/golden-set.js';

describe('golden set (eval/fixtures)', () => {
  it('is well formed: unique ids, judged chunks exist, expected size and mix', async () => {
    const { chunks, queries } = await loadGoldenSet();

    const ids = new Set(chunks.map((c) => c.id));
    expect(ids.size).toBe(chunks.length);
    expect(chunks.length).toBeGreaterThanOrEqual(230);
    expect(queries.length).toBeGreaterThanOrEqual(50);
    expect(new Set(queries.map((q) => q.id)).size).toBe(queries.length);

    for (const chunk of chunks) {
      expect(['doc', 'adr', 'issue']).toContain(chunk.kind);
      expect(['en', 'ru', 'uk']).toContain(chunk.lang);
      expect(chunk.text.length).toBeGreaterThan(40);
    }
    for (const query of queries) {
      const judged = Object.entries(query.relevant);
      expect(judged.length, query.id).toBeGreaterThan(0);
      expect(
        judged.some(([, grade]) => grade === 2),
        query.id,
      ).toBe(true);
      for (const [id, grade] of judged) {
        expect(ids.has(id), `${query.id} → ${id}`).toBe(true);
        expect([1, 2]).toContain(grade);
      }
    }

    // cross-lingual ⇔ every answer graded 2 is in another language than the query.
    const langOf = new Map(chunks.map((c) => [c.id, c.lang]));
    for (const query of queries) {
      const best = Object.entries(query.relevant)
        .filter(([, grade]) => grade === 2)
        .map(([id]) => langOf.get(id));
      const allOther = best.every((lang) => lang !== query.lang);
      expect(query.type === 'cross-lingual', `${query.id} type`).toBe(allOther);
    }

    const langs = new Set(chunks.map((c) => c.lang));
    expect([...langs].sort()).toEqual(['en', 'ru', 'uk']);
    const types = new Set(queries.map((q) => q.type));
    expect([...types].sort()).toEqual([
      'cross-lingual',
      'lexical',
      'paraphrase',
    ]);
  });
});
