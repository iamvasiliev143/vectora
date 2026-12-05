# Standard: Tracing

## Scope

Distributed tracing across services, queues and clients.

## Rules

1. OpenTelemetry SDKs and W3C Trace Context propagation on every inbound and outbound call.
2. Messages carry trace context in headers; consumers link spans to the producer span.
3. Span names are low-cardinality operation names; attributes follow semantic conventions.
4. No personal data or secrets in span attributes or events.
5. Sampling: head sampling by default with tail sampling for errors and slow requests, as configured in the collector.

## Checks

- [ ] A key journey is visible as one trace end to end.
