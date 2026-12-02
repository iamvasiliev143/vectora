import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface GoldenChunk {
  id: string;
  kind: 'doc' | 'adr' | 'issue';
  lang: 'en' | 'ru' | 'uk';
  title: string;
  text: string;
}

export interface GoldenQuery {
  id: string;
  lang: 'en' | 'ru' | 'uk';
  type: 'lexical' | 'paraphrase' | 'cross-lingual';
  query: string;
  /** Chunk id → grade: 2 answers the query, 1 is related. */
  relevant: Record<string, number>;
}

export interface GoldenSet {
  chunks: GoldenChunk[];
  queries: GoldenQuery[];
}

/** `packages/knowledge/eval/fixtures`. */
export const GOLDEN_SET_DIR = fileURLToPath(
  new URL('../../eval/fixtures/', import.meta.url),
);

function parseLines<T>(text: string, file: string): T[] {
  const out: T[] = [];
  text.split('\n').forEach((line, i) => {
    if (line.trim().length === 0) return;
    try {
      out.push(JSON.parse(line) as T);
    } catch {
      // i + 1: the line number in the file, blank lines included.
      throw new Error(`${file}:${i + 1} is not valid JSON`);
    }
  });
  return out;
}

export async function loadGoldenSet(dir = GOLDEN_SET_DIR): Promise<GoldenSet> {
  const files = (await readdir(dir)).sort();
  const chunks: GoldenChunk[] = [];
  for (const file of files.filter((f) => /^corpus-.*\.jsonl$/.test(f))) {
    chunks.push(
      ...parseLines<GoldenChunk>(await readFile(join(dir, file), 'utf8'), file),
    );
  }
  const queries = parseLines<GoldenQuery>(
    await readFile(join(dir, 'queries.jsonl'), 'utf8'),
    'queries.jsonl',
  );
  return { chunks, queries };
}

/** The text that gets indexed for a chunk: its title and body, as the real chunker will do. */
export function chunkText(chunk: GoldenChunk): string {
  return `${chunk.title}\n${chunk.text}`;
}
