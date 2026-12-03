# Accounts and sign-in

> Status: VX-12. Local accounts and browser sessions; the sign-in screens in the web UI and OIDC are separate tasks.

Vectora OS keeps its own accounts. Passwords never leave the instance, and no external identity provider is required. Decision: ADR "Local accounts" (2026-12-03) in the ADR Register.

## First admin

A new instance has no users. While that is the case, the server prints a one-time setup code to its log on every start:

```bash
docker compose logs vectora | grep "setup code"
# … No admin yet. Open the web UI and enter this one-time setup code: 7K2M-QX9D-4HVA
```

Enter the code together with the admin's email and password on the setup screen (or `POST /api/auth/setup`). The code:

- lives only in the server's memory, and a restart prints a new one;
- stops working once the first admin exists; after that, setup answers `409`;
- is the only secret the log ever carries, and only while the instance has no users.

Someone who reaches the instance before you cannot claim it without the code. Two setups at the same moment create one admin.

## Passwords

- At least 12 characters (up to 1024).
- Stored as argon2id (`node:crypto`; memory 19 MiB, 2 passes, parallelism 1) in PHC format. A hash made with older, weaker parameters still verifies and is upgraded at the next sign-in.
- A wrong password and an unknown email get the same answer and take the same time.

## Sessions

| What | Value |
| --- | --- |
| Session cookie | `vectora_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` over HTTPS |
| Ends | after 7 days without use, or 30 days after sign-in, whichever comes first |
| Sign-out | revokes the session on the server and clears the cookies |
| Storage | only SHA-256 hashes of the session and CSRF tokens are in the database (`session` table) |

Every sign-in creates a new session.

### CSRF

Requests that change state with the session cookie (`POST`, `PUT`, `PATCH`, `DELETE`) must:

- carry the header `X-XSRF-TOKEN` with the value of the readable `XSRF-TOKEN` cookie. Angular's `HttpClient` does this by itself;
- have a JSON body;
- come from an allowed `Origin`, when the browser sends one.

Sign-in and setup also check `Origin` and JSON. Agents use Bearer tokens on `/mcp` and are not affected.

## Settings

| Setting | Default | Change with |
| --- | --- | --- |
| Allowed `Origin` hostnames (browser requests) | `localhost`, `127.0.0.1`, `[::1]` | `VECTORA_ALLOWED_ORIGINS` (comma-separated; the same list as for `/mcp`) |
| `Secure` cookie flag | `auto`: set when the request came over TLS or through a proxy sending `X-Forwarded-Proto: https` | `VECTORA_SECURE_COOKIES=auto\|on\|off` |

Behind a reverse proxy with TLS, add the public hostname to `VECTORA_ALLOWED_ORIGINS`.

Without `DATABASE_URL` there are no accounts and no `/api/auth` endpoints; the server logs a warning. Workers (`ROLE=worker`) serve no HTTP and print no setup code.

## API

All schemas are in `packages/contracts` (`auth.ts`).

| Endpoint | What |
| --- | --- |
| `GET /api/auth/setup` | `{ setupRequired }` |
| `POST /api/auth/setup` | `{ setupCode, email, password }` → `201`, session cookies, `{ user }` |
| `POST /api/auth/login` | `{ email, password }` → `200`, session cookies, `{ user }`; `401` on bad credentials |
| `POST /api/auth/logout` | session + CSRF → `204`, cookies cleared |
| `GET /api/auth/me` | session → `{ user }`; `401` without one |

`user` is `{ id, email, instanceAdmin }`, nothing more.

## Not yet

- No limit on sign-in attempts. argon2id slows guessing down, but there is no lockout.
- Password change and reset come with the CLI (`vectora reset-password`, VX-11). Both revoke every session of the user.
