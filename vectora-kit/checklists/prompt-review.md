# Checklist: Prompt review

Owner: `ai-engineer` · Used in: prompt and agent prompt changes

## When to use

Changes to system prompts, tool descriptions, few-shot examples, output schemas, agent profiles or the agent preamble.

## Checklist

### Clarity

- [ ] Task, audience, constraints and output format are explicit.
- [ ] No contradictory instructions; priorities stated.

### Grounding

- [ ] Context delimited; untrusted content marked as data.
- [ ] Examples cover edge and failure cases.

### Output

- [ ] Structured output with a schema and validation.
- [ ] Refusal and "unknown" behaviour defined.

### Evidence

- [ ] Before/after eval on the same set with the same settings.
- [ ] Prompt versioned with a changelog entry.

## Evidence

Eval comparison attached to the PR.
