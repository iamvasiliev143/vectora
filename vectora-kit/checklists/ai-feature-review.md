# Checklist: AI feature review

Owner: `ai-evaluator` · Used in: ai-feature workflow

## When to use

Any feature where an LLM or ML model affects user-visible behaviour or actions.

## Checklist

### Quality

- [ ] Eval set representative of real use, including adversarial cases; versioned.
- [ ] Baseline and current scores recorded; threshold approved by the owner.
- [ ] Model-graded scores validated against human labels.

### Safety

- [ ] Untrusted inputs mapped; injection tests in CI.
- [ ] Consequential actions require confirmation or human review.
- [ ] Output validated against a schema before use.

### Data

- [ ] Data sent to providers approved; no personal data without privacy approval.
- [ ] Prompts and outputs logged without personal data.

### Operations

- [ ] Timeouts, retries, fallbacks and degraded mode.
- [ ] Cost per request and latency measured and within budget.
- [ ] Model and prompt versions recorded with each output.

## Evidence

Eval report and review notes linked from the PR and ADR.
