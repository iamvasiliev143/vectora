# Standard: Logging

## Scope

Application and service logs.

## Rules

1. Structured logs (JSON) with fields: timestamp, level, service, version, environment, trace_id, span_id, event, message.
2. Log events, not prose: a stable `event` name plus fields.
3. Levels: ERROR — action needed; WARN — degraded but handled; INFO — business-relevant state changes; DEBUG — off in production by default.
4. Never log secrets, tokens, passwords, full request/response bodies, or personal data; mask identifiers where needed.
5. Every error log carries the error type and a correlation id; stack traces stay server-side.
6. Log volume has a budget; noisy logs are sampled or removed.

## Checks

- [ ] No PII or secrets in sample logs.
- [ ] trace_id present on request logs.
