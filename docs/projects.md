# Projects and members

> Status: VX-92. REST API; screens for projects come with their own task.

A project holds its members and their roles; everything else in Vectora OS (issues, documents, decisions, knowledge) will belong to a project. Decisions: VX-ADR-11 and VX-ADR-31 (roles and what each may do), VX-ADR-33 (identity, versions, idempotency).

## Identity

- `id` is a UUID. URLs, MCP tools and API tokens (`--project <id>`) use it.
- `key` is the short human name used in issue keys such as `VX-12`: 2–10 characters, a capital letter first, then capitals and digits. It is set at creation and never changes. `*` is not a key.

## Who may do what

| Who | May |
| --- | --- |
| Instance admin | create projects (owner: themselves or `ownerEmail`), make someone an owner of any project. Nothing else: an admin sees a project's content only with a role in it |
| `viewer` | read the project and its member list |
| `owner` | change name and description, add members, change roles, remove members |

A project always keeps at least one owner: demoting or removing the last one answers `409 LAST_OWNER`. A project you have no role in answers `404`, as if it did not exist.

## Changing data safely

Every mutation carries an `Idempotency-Key` header (1–255 printable ASCII characters; a fresh UUID per user action is a good choice):

- Repeating a request with the same key and body returns the stored result with `Idempotent-Replayed: true`, and changes nothing again, even when the repeats run in parallel.
- The same key with a different body answers `409 IDEMPOTENCY_CONFLICT`.
- Without the header: `400 IDEMPOTENCY_KEY_REQUIRED`.
- Results are kept for 24 hours. A request that failed is not stored, so it can be retried with the same key.

Changing an existing record also needs its current `expectedVersion`. If someone changed it meanwhile, the answer is `409 VERSION_CONFLICT` with `currentVersion`: reload, then decide again.

## API

Schemas: `packages/contracts` (`projects.ts`). All endpoints need a session (see [Accounts and sign-in](authentication.md)); mutations also need the CSRF header.

| Endpoint | What |
| --- | --- |
| `GET /api/projects` | projects you have a role in |
| `POST /api/projects` | `{ key, name, description?, ownerEmail? }` → `201 { project }` (instance admin) |
| `GET /api/projects/:id` | `{ project }` |
| `PATCH /api/projects/:id` | `{ name?, description?, expectedVersion }` → `{ project }` (owner) |
| `GET /api/projects/:id/members` | `{ members: [{ userId, email, role, version }] }` |
| `POST /api/projects/:id/members` | `{ email, role }` → `201 { member }` (owner; admin: role `owner` only) |
| `PATCH /api/projects/:id/members/:userId` | `{ role, expectedVersion }` → `{ member }` (owner; admin: role `owner` only) |
| `DELETE /api/projects/:id/members/:userId?expectedVersion=n` | `204` (owner) |

Error codes in the body (`code`): `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_CONFLICT`, `VERSION_CONFLICT`, `PROJECT_KEY_TAKEN`, `USER_NOT_FOUND` (422), `ALREADY_MEMBER`, `LAST_OWNER`.

## Not yet

- Archiving and deleting projects (`project.delete`), repositories of a project.
- Audit records for creating projects and changing members come with the audit log (VX-30); until then the server logs them with ids only.
