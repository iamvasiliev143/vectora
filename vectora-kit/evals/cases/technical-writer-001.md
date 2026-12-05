---
id: technical-writer-001
agent: technical-writer
skills: [documentation]
kind: process
difficulty: easy
---

# technical-writer-001: Update docs after a command was renamed.

## Task

Update docs after a command was renamed.

## Input

`npm run lint:docs` renamed to `npm run check:links`; three documents mention the old name, one duplicates a paragraph. All data is synthetic.

## Expected

All mentions updated; duplicate replaced by a link; check passes.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- All mentions updated (3)
- Duplicate consolidated (2)
- Links valid (2)
