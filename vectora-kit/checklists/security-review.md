# Checklist: Security review

Owner: `security-reviewer` · Used in: pre-merge security gate

## When to use

Changes to authentication, authorization, sessions, secrets, trust boundaries, external integrations, dependencies, personal data or invariants.

## Checklist

### Access control

- [ ] Every new endpoint or handler checks authorization at the resource level.
- [ ] Tenant and user scope derived from credentials; cross-tenant access returns 404 — tested.
- [ ] No privilege escalation through mass assignment or role fields.

### Input

- [ ] Input validated by schema; size limits; allow-lists.
- [ ] Parameterized queries; no shell or template injection sinks.
- [ ] Outbound URLs only from approved configuration (SSRF).

### Secrets and data

- [ ] No secrets in code, config, logs or tests.
- [ ] No personal data in logs, events or analytics.
- [ ] Encryption and key handling via vetted libraries.

### Sessions and tokens

- [ ] Token validation checks issuer, audience, expiry and signature algorithm allow-list.
- [ ] Cookies HttpOnly, Secure, SameSite; CSRF protections where needed.

### Supply chain

- [ ] New dependencies have an ADR and a dependency review.
- [ ] CI actions pinned; no new broad tokens.

### AI and agents

- [ ] Untrusted content reaching models is delimited and cannot trigger consequential tools without confirmation.

## Evidence

Security report (`vectora-kit/templates/security-report.md`) with PASS/FAIL per item, linked in the PR.
