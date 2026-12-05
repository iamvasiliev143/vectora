# Standard: Documentation

## Scope

All Markdown documents in the repository.

## Rules

1. Every fact, number and rule lives in one document; others link to it.
2. Terms follow the [glossary](../../docs/glossary.md); new terms go there first.
3. Every document is reachable: from `docs/README.md` or from its directory README.
4. Links are relative inside the repository; external links use full URLs.
5. Status is stated neutrally; results are claimed only with evidence.
6. Accepted ADRs are never rewritten, only refined or superseded.
7. Write for the newcomer: purpose first, then how, then details.

## Checks

- [ ] `npm run check:docs` and `npm run check:framework` pass.
