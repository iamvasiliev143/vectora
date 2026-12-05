# Threat model template

Copy it into the project's threat model document (for example `docs/security/threat-model.md`) and fill in only what applies. The catalog rows are hints, not ready conclusions: a mitigation is recorded with a link to this project's ADR, document or test.

## Scope and assets

| Asset | Owner | Where described | Value to an attacker |
| --- | --- | --- | --- |
| <data, key, session, resource> | <role> | <document or "not described"> | <what compromise gives> |

## Flows and trust boundaries

| Flow | From → to | Trust boundary | Protocol | Authentication |
| --- | --- | --- | --- | --- |
| F-01 | <client → API> | <internet / internal network / third-party service> | <HTTPS> | <session, token, signature, mTLS> |

## STRIDE catalog per boundary

| Boundary | Threat (STRIDE) | Example | Where to look for a mitigation |
| --- | --- | --- | --- |
| Client → API | Spoofing | Session theft, CSRF on a state-changing command | ADR on authentication and sessions |
| | Information disclosure | An internal service token or extra data in a response | Tokens stay on the server, response schemas |
| | Denial of service | Code brute force, mass sign-ups, heavy queries | Rate and size limits, pagination |
| Administrator → admin panel | Spoofing | Sign-in without a second factor, session replay | ADR on staff sign-in |
| | Elevation of privilege | Acting outside one's scope, self-approval | Role and scope model, separation of duties |
| | Repudiation | No trace of a privileged change | Audit in the same transaction |
| External service → webhook | Spoofing | A request without a signature or with someone else's key | Signature over the raw body, key rotation |
| | Tampering | Repeated or reordered notifications | Time window, one-time ID, idempotency |
| System → external API | Address spoofing | SSRF through an address from the request or a redirect | Address only from approved configuration |
| | Information disclosure | An API key in logs or errors | Secret store, log filter |
| Service → storage | Information disclosure | A query without a scope sees other tenants' rows | Tenant isolation in code and storage |
| | Tampering | Modifying or deleting the audit log | Application role permissions, immutability |
| CI and supply chain → environment | Tampering | A compromised dependency or CI action | Lockfile, version pinning, dependency audit |
| | Elevation of privilege | A deployment secret available to a branch with untrusted code | Separating secrets by environment and CI event |

## Attack trees (starters)

```text
Goal: access another tenant's data
├─ Put someone else's ID into a request parameter → mitigation: scope from credentials, 404 for someone else's resource
├─ A query without a scope through a background job → mitigation: the job carries the scope, test "no scope → 0 rows"
└─ Scope leaking through the connection pool → mitigation: scope bound to the transaction

Goal: escalate to administrator
├─ Self-assigning a role → mitigation: permissions changed only by another administrator, audit
├─ Stealing an administrator's session → mitigation: second factor, short sessions, step-up
└─ A compromised dependency → mitigation: lockfile, audit, least privilege for the process
```

## Threat register

| ID | Threat | Boundary | Likelihood | Impact | Mitigation | Evidence | Owner | Residual risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | <description> | <boundary> | low / medium / high | low / medium / high | <mitigation or "no mitigation"> | <ADR, test, file:line> | <role> | <level, human decision> |

Residual risk of medium and above is recorded as the owner's decision with a date. Without a decision the threat stays open.

## Items for security review

- <what `independent-security-review` must check in this feature's diff>
