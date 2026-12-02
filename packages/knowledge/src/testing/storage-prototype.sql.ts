/**
 * Prototype of the embedding storage proposed in VX-ADR-27 (embedding sets, a partial HNSW
 * index per set; VX-5 spike). It exists to test the design on real pgvector; the
 * production schema is a Drizzle migration in packages/db (separate task) and may rename things.
 */
export const STORAGE_PROTOTYPE_SQL = `
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE knowledge_source (
  id bigserial PRIMARY KEY,
  title text NOT NULL
);

-- One embedding space: provider + model + dimension. Vectors of different sets never mix.
CREATE TABLE embedding_set (
  id bigserial PRIMARY KEY,
  provider text NOT NULL,
  model text NOT NULL,
  dimension integer NOT NULL CHECK (dimension BETWEEN 1 AND 4000),
  status text NOT NULL CHECK (status IN ('building', 'active', 'retired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz,
  retired_at timestamptz
);
-- At most one set answers queries.
CREATE UNIQUE INDEX embedding_set_one_active ON embedding_set ((true)) WHERE status = 'active';

CREATE TABLE source_version (
  id bigserial PRIMARY KEY,
  source_id bigint NOT NULL REFERENCES knowledge_source (id) ON DELETE CASCADE,
  -- The newest set this version has vectors in; NULL = FTS only (embeddings off or not yet done).
  -- A reindex backfills every current version whose set_id is not the building set.
  set_id bigint REFERENCES embedding_set (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_chunk (
  id bigserial PRIMARY KEY,
  version_id bigint NOT NULL REFERENCES source_version (id) ON DELETE CASCADE,
  ord integer NOT NULL,
  body text NOT NULL,
  -- FTS works with no embedding set at all (invariant: search without an LLM).
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', body)) STORED
);
CREATE INDEX knowledge_chunk_tsv ON knowledge_chunk USING gin (tsv);

-- No fixed dimension on the column: each set has its own, enforced by its partial index cast.
CREATE TABLE knowledge_embedding (
  set_id bigint NOT NULL REFERENCES embedding_set (id) ON DELETE CASCADE,
  chunk_id bigint NOT NULL REFERENCES knowledge_chunk (id) ON DELETE CASCADE,
  embedding vector NOT NULL,
  PRIMARY KEY (set_id, chunk_id)
);
CREATE INDEX knowledge_embedding_chunk ON knowledge_embedding (chunk_id);

-- The dimension of a set is checked on every write, also while the set is building and has no
-- index yet: one wrong vector would otherwise make CREATE INDEX CONCURRENTLY fail and leave an
-- INVALID index behind.
CREATE FUNCTION knowledge_embedding_check_dimension() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  expected integer;
BEGIN
  SELECT dimension INTO expected FROM embedding_set WHERE id = NEW.set_id;
  IF vector_dims(NEW.embedding) <> expected THEN
    RAISE EXCEPTION 'embedding set % expects % dimensions, got %',
      NEW.set_id, expected, vector_dims(NEW.embedding);
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER knowledge_embedding_dimension
  BEFORE INSERT OR UPDATE OF embedding, set_id ON knowledge_embedding
  FOR EACH ROW EXECUTE FUNCTION knowledge_embedding_check_dimension();
`;
