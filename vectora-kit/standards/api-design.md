# Standard: API design

## Scope

HTTP, GraphQL and gRPC APIs, internal and external.

## Rules

1. Schema-first: OpenAPI, GraphQL SDL or proto is the contract, reviewed before implementation.
2. REST: plural resource nouns, standard methods and status codes; `Idempotency-Key` for retried creates; cursor pagination with `limit`; filtering and sorting via query parameters.
3. Errors: `application/problem+json` with stable `type` codes and a request id; no stack traces.
4. Naming: camelCase JSON fields, ISO 8601 UTC timestamps, money as integer minor units plus currency.
5. Resources outside the caller's scope return 404.
6. Every API has rate limits, authentication and documented error catalogue.
7. Changes are additive by default; breaking changes follow the [versioning standard](versioning.md).

## Checks

- [ ] Contract reviewed by `api-engineer`.
- [ ] Contract tests exist for consumers.
