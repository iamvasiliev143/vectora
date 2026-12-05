# Standard: Architecture

## Scope

Principles every design and ADR follows.

## Rules

1. Decisions are explicit: significant choices are ADRs; major ones go through the Architecture Council.
2. Boundaries follow the domain; each piece of data has exactly one owning module or service.
3. Dependencies point toward policy (domain), never toward details (frameworks, I/O); enforced by tooling where possible.
4. Prefer the simplest structure that meets requirements: modular monolith before microservices; managed services before self-hosted.
5. Design for failure: every remote call has a timeout and failure behaviour; every write path has an idempotency story.
6. Reversibility is a first-class criterion; irreversible steps are named and approved.
7. Security, privacy, observability and cost are assessed for every option, not added later.

## Checks

- [ ] ADR exists for significant changes.
- [ ] No dependency-direction violations.
- [ ] Failure modes documented.
