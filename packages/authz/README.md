# @vectora-os/authz

The single authorization check of Vectora OS: roles, the permission matrix and `authorize()`. Pure TypeScript with no I/O (`platform:shared`), so REST, MCP, workers and search all call the same function.

Decisions: VX-ADR-11 (one organization per instance, project-level roles, app-level authz instead of RLS) and its refinement, the RBAC permission matrix accepted on 2026-12-03 (VX-13). Both live in the ADR Register in Notion until dogfooding.

## Model

- **Project roles**, lowest first: `viewer` < `member` < `maintainer` < `owner`. Each role includes everything the roles before it may do.
- **Instance admin** (`user.is_instance_admin`): manages users, instance settings, creates projects and assigns their owners. It gives **no** access to project content; an admin reads a project only through a project role.
- **Agent** (API token): only the actions its scopes allow, only in the projects of its token. Never an action that needs `maintainer` or above.
- **Separation of duties:** nobody decides an approval they requested.

| Role         | Adds                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| `viewer`     | `project.read`, `issue.read`, `document.read`, `decision.read`, `knowledge.search`, `agent_run.read`         |
| `member`     | `issue.write`, `document.write`, `decision.propose`, `agent_run.start`, `approval.request`, `handoff.create` |
| `maintainer` | `approval.decide` (not one's own request), `decision.decide`, `repository.manage`, `token.manage`            |
| `owner`      | `member.manage`, `project.settings`, `project.delete`                                                        |

Token scope `mcp:read` allows exactly the `viewer` actions. The table in `src/lib/policy.ts` is the source; `authorize.spec.ts` spells the matrix out so a policy change has to change the test too.

## Usage

Load the principal (user with their project roles, or the token) and the resource first, then ask:

```ts
import { authorize, denialStatus, projectScope } from '@vectora-os/authz';

const decision = authorize(principal, { action: 'issue.write', projectId });
if (!decision.allowed) {
  // 'not_found' when the caller has no access to the project at all, so it cannot learn which
  // projects exist; 'forbidden' otherwise.
  throw denialStatus(decision.reason) === 'not_found'
    ? notFound()
    : forbidden();
}
```

- **REST and MCP:** one `authorize()` per request on the target project; a denial maps through `denialStatus()` to 404 or 403.
- **Approvals:** `{ action: 'approval.decide', projectId, requestedBy }` — the requester is required.
- **Search and lists:** `projectScope(principal, action)` returns `{ kind: 'all' }` or the project ids to filter on inside the query; it agrees with `authorize()` for every project.
- **Workers:** a job that acts for a principal calls `authorize()` with that principal before acting, exactly as the request would have.

Unknown actions, missing project ids, roles outside the list and project ids such as `__proto__` are denied (`invalid_request` / `not_a_member`).

## Tests

`pnpm nx test authz`
