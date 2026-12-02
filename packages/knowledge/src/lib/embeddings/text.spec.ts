import {
  createEmbeddingIndexSql,
  embeddingStorage,
  nearestChunksSql,
} from './storage.js';
import { l2Normalize, prefixesFor, toBatches, withPrefix } from './text.js';

describe('l2Normalize', () => {
  it('scales to unit length', () => {
    const v = l2Normalize([3, 4], 2);
    expect(Array.from(v)).toEqual([0.6000000238418579, 0.800000011920929]);
  });

  it.each([
    [[0, 0, 0], /zero vector/],
    [[1, Number.NaN, 0], /finite number/],
    [[1, '2', 0], /finite number/],
    ['not a vector', /other than a vector/],
  ])('refuses %j', (raw, message) => {
    expect(() => l2Normalize(raw, 3)).toThrow(message);
  });
});

describe('prefixesFor', () => {
  it.each([
    ['nomic-embed-text', 'search_query: ', 'search_document: '],
    ['nomic-embed-text:v1.5', 'search_query: ', 'search_document: '],
    ['intfloat/multilingual-e5-large', 'query: ', 'passage: '],
    ['jeffh/intfloat-multilingual-e5-small:f16', 'query: ', 'passage: '],
    ['embeddinggemma', 'task: search result | query: ', 'title: none | text: '],
    [
      'mxbai-embed-large',
      'Represent this sentence for searching relevant passages: ',
      '',
    ],
    ['all-minilm', '', ''],
    ['text-embedding-3-small', '', ''],
    ['bge-m3', '', ''],
  ])('%s', (model, query, document) => {
    expect(prefixesFor(model)).toEqual({ query, document });
  });

  it('applies the prefix of the input type', () => {
    expect(withPrefix(['x'], 'query', prefixesFor('nomic-embed-text'))).toEqual(
      ['search_query: x'],
    );
  });
});

describe('toBatches', () => {
  it('limits items and characters, keeps order, sends an oversized text alone', () => {
    expect(
      toBatches(['aa', 'bb', 'cc', 'dd', 'ee'], { maxItems: 2, maxChars: 100 }),
    ).toEqual([['aa', 'bb'], ['cc', 'dd'], ['ee']]);
    expect(
      toBatches(['aaaa', 'b', 'cccccccc', 'd'], { maxItems: 10, maxChars: 5 }),
    ).toEqual([['aaaa', 'b'], ['cccccccc'], ['d']]);
    expect(toBatches([])).toEqual([]);
  });
});

describe('embeddingStorage', () => {
  it.each([
    [384, 'vector(384)', 'vector_cosine_ops'],
    [2000, 'vector(2000)', 'vector_cosine_ops'],
    [2001, 'halfvec(2001)', 'halfvec_cosine_ops'],
    [3072, 'halfvec(3072)', 'halfvec_cosine_ops'],
    [4000, 'halfvec(4000)', 'halfvec_cosine_ops'],
  ])('%i → %s', (dimension, sqlType, opclass) => {
    expect(embeddingStorage(dimension)).toMatchObject({ sqlType, opclass });
  });

  it.each([0, -1, 1.5, 4001])('refuses %d', (dimension) => {
    expect(() => embeddingStorage(dimension)).toThrow();
  });

  it('builds the partial index and the query with the same expression', () => {
    expect(createEmbeddingIndexSql(7, 768)).toBe(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS knowledge_embedding_set_7_hnsw ON knowledge_embedding ' +
        'USING hnsw ((embedding::vector(768)) vector_cosine_ops) WHERE set_id = 7',
    );
    expect(nearestChunksSql(7, 768)).toContain(
      'WHERE set_id = 7 ORDER BY embedding::vector(768) <=> $1::vector(768)',
    );
  });

  it.each([0, -3, 1.5, Number.NaN])('refuses set id %d in SQL', (setId) => {
    expect(() => createEmbeddingIndexSql(setId, 8)).toThrow(
      /Invalid embedding set id/,
    );
  });
});
