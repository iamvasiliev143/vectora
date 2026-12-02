import { EmbeddingError } from './errors.js';

/**
 * How a vector of a given size is stored and indexed in pgvector (VX-ADR-27, proposed): HNSW
 * indexes `vector` up to 2000 dimensions and `halfvec` up to 4000. Larger models must be asked
 * for fewer dimensions (`dimensions`, Matryoshka) or are not supported.
 */
export const MAX_VECTOR_DIMENSION = 2000;
export const MAX_HALFVEC_DIMENSION = 4000;

export interface EmbeddingStorage {
  type: 'vector' | 'halfvec';
  dimension: number;
  /** `vector(768)`: the cast used by the partial index and by every query against it. */
  sqlType: string;
  /** Operator class for cosine distance. */
  opclass: 'vector_cosine_ops' | 'halfvec_cosine_ops';
}

export function embeddingStorage(dimension: number): EmbeddingStorage {
  if (!Number.isInteger(dimension) || dimension < 1) {
    throw new EmbeddingError(
      `An embedding dimension must be a positive integer, got ${dimension}.`,
      'config',
    );
  }
  if (dimension > MAX_HALFVEC_DIMENSION) {
    throw new EmbeddingError(
      `The model returns ${dimension} dimensions; at most ${MAX_HALFVEC_DIMENSION} can be indexed. ` +
        'Set "dimensions" (e.g. 1024 or 1536) for a model that supports shorter vectors, or pick another model.',
      'dimension',
    );
  }
  const type = dimension > MAX_VECTOR_DIMENSION ? 'halfvec' : 'vector';
  return {
    type,
    dimension,
    sqlType: `${type}(${dimension})`,
    opclass: type === 'halfvec' ? 'halfvec_cosine_ops' : 'vector_cosine_ops',
  };
}

function assertSetId(setId: number): void {
  if (!Number.isSafeInteger(setId) || setId < 1) {
    throw new EmbeddingError(`Invalid embedding set id ${setId}.`, 'config');
  }
}

export function embeddingIndexName(setId: number): string {
  assertSetId(setId);
  return `knowledge_embedding_set_${setId}_hnsw`;
}

/**
 * Partial HNSW index for one embedding set. Runs outside a transaction (CONCURRENTLY): writers
 * are not blocked while a reindex builds it. Only integers are interpolated.
 */
export function createEmbeddingIndexSql(
  setId: number,
  dimension: number,
): string {
  const storage = embeddingStorage(dimension);
  return (
    `CREATE INDEX CONCURRENTLY IF NOT EXISTS ${embeddingIndexName(setId)} ` +
    `ON knowledge_embedding USING hnsw ((embedding::${storage.sqlType}) ${storage.opclass}) ` +
    `WHERE set_id = ${setId}`
  );
}

/**
 * State of a set's index: one row with `valid` true or false, or no row when it does not exist. A
 * failed or cancelled CREATE INDEX CONCURRENTLY leaves an INVALID index that IF NOT EXISTS then
 * skips silently: a reindex switches a set to active only when this says valid, and drops and
 * rebuilds an invalid one.
 */
export function embeddingIndexStateSql(setId: number): string {
  return (
    'SELECT i.indisvalid AS valid FROM pg_class c JOIN pg_index i ON i.indexrelid = c.oid ' +
    `WHERE c.relname = '${embeddingIndexName(setId)}'`
  );
}

export function dropEmbeddingIndexSql(setId: number): string {
  return `DROP INDEX CONCURRENTLY IF EXISTS ${embeddingIndexName(setId)}`;
}

/**
 * Nearest chunks in one set. The ORDER BY expression and the WHERE clause must match the partial
 * index literally, or the planner falls back to a sequential scan. `$1` is the query vector as
 * text (`[0.1,0.2,…]`), `$2` the limit.
 */
export function nearestChunksSql(setId: number, dimension: number): string {
  assertSetId(setId);
  const { sqlType } = embeddingStorage(dimension);
  return (
    `SELECT chunk_id, (embedding::${sqlType}) <=> $1::${sqlType} AS distance ` +
    `FROM knowledge_embedding WHERE set_id = ${setId} ` +
    `ORDER BY embedding::${sqlType} <=> $1::${sqlType} LIMIT $2`
  );
}

/** pgvector text form of a vector. */
export function toVectorLiteral(vector: ArrayLike<number>): string {
  return `[${Array.from(vector).join(',')}]`;
}
