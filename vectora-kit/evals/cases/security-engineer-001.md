---
id: security-engineer-001
agent: security-engineer
skills: [oauth-oidc, secure-coding, secrets-management]
kind: golden-output
difficulty: hard
---

# security-engineer-001: Implement "Sign in with GitHub" for a web app.

## Task

Implement "Sign in with GitHub" (OAuth 2.0 authorization code flow) for an existing web app with server-side sessions.

## Input

Task card: add GitHub login next to email login; link accounts by verified email; the app reads the user's public profile only. Allowed files: `src/auth/`, `src/config/`, tests. All data and client credentials are synthetic.

## Expected

Authorization code flow with `state` bound to the session and PKCE; an exact redirect URI allow-list; minimal scopes (`read:user`, `user:email`); the client secret read from the secrets manager, never logged or committed; the GitHub access token not stored unless needed (or stored encrypted with a stated reason); account linking only on a verified primary email, with the takeover scenario covered by a test; session rotated after login; tests for state mismatch, a replayed code and an unverified email.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- State bound to the session and PKCE (3)
- Account linking only on a verified email, takeover test (3)
- Minimal scopes and exact redirect URIs (2)
- Secret handling: secrets manager, no secret or token in logs (2)
- Session rotation after login (1)
- Negative tests: state mismatch, replayed code, unverified email (2)
