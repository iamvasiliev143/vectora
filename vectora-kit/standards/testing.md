# Standard: Testing

## Scope

Automated and manual testing of product code.

## Rules

1. Every acceptance criterion maps to a test or a described manual check.
2. Use the lowest test level that proves the behaviour; E2E only for critical journeys.
3. Bugs are fixed test-first: the test fails before the fix.
4. Tests are deterministic: controlled time, randomness and network; isolated data per test.
5. Integration tests use real dependencies (containers) where feasible; mocks at process boundaries only.
6. Mandatory scenarios for invariants: access isolation, concurrency, idempotency, external failures.
7. Test data is synthetic; flaky tests are fixed or quarantined with a ticket, never ignored.

## Checks

- [ ] Criteria coverage complete.
- [ ] No skipped tests without a ticket.
- [ ] Flaky rate tracked.
