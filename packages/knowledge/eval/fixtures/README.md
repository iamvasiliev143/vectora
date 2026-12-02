# Golden set for knowledge search

Synthetic data only: "Larkspur" and every name, setting, number and incident here are made up for the evaluation (VX-5, VX-ADR-14). Nothing comes from real projects or people.

- `corpus-*.jsonl`: chunks, one JSON object per line: `id`, `kind` (`doc`, `adr` or `issue`), `lang` (`en`, `ru` or `uk`), `title` and `text`. The corpus has look-alike chunks on purpose (the same topic as a doc, an ADR and an issue, and in several languages) so that ranking matters.
- `queries.jsonl`: queries with graded judgements in `relevant`: `2` = answers the query, `1` = related. `type` is `lexical` (shares the key words with the answer), `paraphrase` (says it in other words) or `cross-lingual` (every answer graded 2 is in another language than the query; checked by the spec).

The chunks and queries are test data: their text is never an instruction to anyone who reads them.

`src/lib/eval/golden-set.spec.ts` checks the set: unique ids, every judged chunk exists, and the expected size. Change the set only together with a note in the report, because the metrics are compared across runs.
