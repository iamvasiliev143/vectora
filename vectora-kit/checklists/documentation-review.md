# Checklist: Documentation review

Owner: `technical-writer` · Used in: docs changes, after features

## When to use

Any change to documents, agents, skills or framework directories.

## Checklist

### Accuracy

- [ ] Statements match the code and accepted ADRs.
- [ ] Commands shown actually run.

### Single source

- [ ] No fact duplicated; others link to the canonical document.
- [ ] New terms added to the glossary first.

### Structure

- [ ] New document linked from a table of contents or README.
- [ ] Status stated neutrally; results claimed only with evidence.

### Checks

- [ ] `npm run check:docs` passes.
- [ ] `npm run check:framework` passes.

## Evidence

Gate output in the handoff report.
