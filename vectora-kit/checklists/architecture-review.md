# Checklist: Architecture review

Owner: `code-reviewer` · Used in: architecture-change workflow, design reviews

## When to use

Before a council on a design or RFC, and when checking code against accepted ADRs.

## Checklist

### Problem

- [ ] The problem, constraints and NFRs are stated with sources.
- [ ] At least two options plus "change nothing" are compared.

### Structure

- [ ] Boundaries follow the domain (bounded contexts) and data has one owner.
- [ ] Dependency direction points inward; no cycles between modules.
- [ ] Contracts are explicit, versioned and owned.

### Qualities

- [ ] Security impact assessed with `security-architect`.
- [ ] Performance and capacity impact estimated or measured.
- [ ] Operability: observability, failure modes, rollback.
- [ ] Cost: build and run, three-year view.
- [ ] Reversibility stated; point of no return named.

### Consistency

- [ ] Conforms to accepted ADRs or explicitly supersedes one.
- [ ] Fits the technology radar or justifies an exception.
- [ ] Major decision routed to the Architecture Council.

## Evidence

Architecture review report (`vectora-kit/templates/architecture-review.md`) linked from the RFC or ADR.
