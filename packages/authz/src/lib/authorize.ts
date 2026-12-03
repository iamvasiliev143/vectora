// SPDX-License-Identifier: AGPL-3.0-only
import type { ApiTokenScope } from '@vectora-os/contracts';
import {
  type InstanceAction,
  type ProjectAction,
  type ProjectRole,
  PROJECT_ACTION_MIN_ROLE,
  PROJECT_ACTIONS,
  SCOPE_ACTIONS,
  isAgentAllowed,
  isInstanceAction,
  isProjectAction,
  isProjectRole,
  roleAtLeast,
} from './policy.js';

/** A signed-in person. `projectRoles` maps project id → role and holds only the projects they belong to. */
export interface UserPrincipal {
  kind: 'user';
  userId: string;
  instanceAdmin: boolean;
  projectRoles: Readonly<Record<string, ProjectRole>>;
}

/** A coding agent calling with an API token. It is never a human and never acts above the member level. */
export interface AgentPrincipal {
  kind: 'agent';
  tokenId: string;
  scopes: readonly ApiTokenScope[];
  /** Projects the token is limited to, or `'all'` for every project of the instance. */
  projects: readonly string[] | 'all';
}

export type Principal = UserPrincipal | AgentPrincipal;

/** Who asked for an approval: compared with the decider to enforce separation of duties. */
export type PrincipalRef =
  { kind: 'user'; userId: string } | { kind: 'agent'; tokenId: string };

export type AuthorizeRequest =
  | { action: InstanceAction }
  | {
      action: Exclude<ProjectAction, 'approval.decide'>;
      projectId: string;
    }
  | { action: 'approval.decide'; projectId: string; requestedBy: PrincipalRef };

export type DenyReason =
  /** The user has no role in the project. */
  | 'not_a_member'
  /** The user's project role is below the action's minimum role. */
  | 'role_too_low'
  /** An instance action by someone who is not an instance admin. */
  | 'instance_admin_required'
  /** The token is not limited to this project. */
  | 'project_not_in_token'
  /** None of the token's scopes allows the action. */
  | 'missing_scope'
  /** The action is human-only (approvals, decisions, repositories, tokens, members, settings). */
  | 'agent_not_allowed'
  /** Nobody decides an approval they requested. */
  | 'self_approval'
  /** Unknown action or malformed request: denied by default. */
  | 'invalid_request';

export type AuthorizeDecision =
  { allowed: true } | { allowed: false; reason: DenyReason };

const ALLOW: AuthorizeDecision = { allowed: true };
const deny = (reason: DenyReason): AuthorizeDecision => ({
  allowed: false,
  reason,
});

/**
 * The single authorization check for REST, MCP, workers and search (spec §4.1, VX-ADR-11).
 * Pure and synchronous: callers load the principal (memberships, token) and the resource first.
 * Deny by default: anything not explicitly allowed by the matrix is denied.
 */
export function authorize(
  principal: Principal,
  request: AuthorizeRequest,
): AuthorizeDecision {
  // Callers may build both arguments from parsed input, so their runtime shape is checked: a
  // non-string action (e.g. `['approval.decide']`) would otherwise match the action tables by
  // string coercion and slip past the approval checks below.
  if (!isKnownPrincipal(principal)) return deny('invalid_request');
  if (typeof request !== 'object' || request === null) {
    return deny('invalid_request');
  }
  const action: unknown = request.action;
  if (typeof action !== 'string') return deny('invalid_request');

  if (isInstanceAction(action)) {
    return principal.kind === 'user' && principal.instanceAdmin === true
      ? ALLOW
      : deny('instance_admin_required');
  }

  if (!isProjectAction(action) || !('projectId' in request)) {
    return deny('invalid_request');
  }
  const { projectId } = request;
  if (typeof projectId !== 'string' || projectId === '') {
    return deny('invalid_request');
  }
  if (action === 'approval.decide' && !isPrincipalRef(request)) {
    return deny('invalid_request');
  }

  const decision =
    principal.kind === 'user'
      ? authorizeUser(principal, action, projectId)
      : authorizeAgent(principal, action, projectId);
  if (
    !decision.allowed ||
    action !== 'approval.decide' ||
    !('requestedBy' in request)
  ) {
    return decision;
  }
  return isSamePrincipal(principal, request.requestedBy)
    ? deny('self_approval')
    : decision;
}

function authorizeUser(
  user: UserPrincipal,
  action: ProjectAction,
  projectId: string,
): AuthorizeDecision {
  const role = roleIn(user, projectId);
  if (!role) return deny('not_a_member');
  return roleAtLeast(role, PROJECT_ACTION_MIN_ROLE[action])
    ? ALLOW
    : deny('role_too_low');
}

function authorizeAgent(
  agent: AgentPrincipal,
  action: ProjectAction,
  projectId: string,
): AuthorizeDecision {
  if (!tokenCoversProject(agent, projectId))
    return deny('project_not_in_token');
  if (!isAgentAllowed(action)) return deny('agent_not_allowed');
  return scopesAllow(agent, action) ? ALLOW : deny('missing_scope');
}

/** Own-property lookup, so ids like `__proto__` or `toString` never resolve to a role. */
function roleIn(user: UserPrincipal, projectId: string): ProjectRole | null {
  if (!isRecord(user.projectRoles)) return null;
  if (!Object.hasOwn(user.projectRoles, projectId)) return null;
  const role = user.projectRoles[projectId];
  return isProjectRole(role) ? role : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Only `'user'` and `'agent'` principals exist; anything else (stale session, future kind) is denied. */
function isKnownPrincipal(principal: unknown): principal is Principal {
  if (typeof principal !== 'object' || principal === null) return false;
  const kind = (principal as { kind?: unknown }).kind;
  return kind === 'user' || kind === 'agent';
}

/** `projects` is `'all'` or an array; a plain string must not match project ids by substring. */
function tokenCoversProject(agent: AgentPrincipal, projectId: string): boolean {
  return (
    agent.projects === 'all' ||
    (Array.isArray(agent.projects) && agent.projects.includes(projectId))
  );
}

function scopesAllow(agent: AgentPrincipal, action: ProjectAction): boolean {
  return (
    Array.isArray(agent.scopes) &&
    agent.scopes.some(
      (scope: ApiTokenScope) =>
        Object.hasOwn(SCOPE_ACTIONS, scope) &&
        SCOPE_ACTIONS[scope].includes(action),
    )
  );
}

/** `approval.decide` must say who requested the approval; without it the request is malformed. */
function isPrincipalRef(request: AuthorizeRequest): boolean {
  const ref = 'requestedBy' in request ? request.requestedBy : undefined;
  return (
    (ref?.kind === 'user' && typeof ref.userId === 'string') ||
    (ref?.kind === 'agent' && typeof ref.tokenId === 'string')
  );
}

function isSamePrincipal(principal: Principal, ref: PrincipalRef): boolean {
  return principal.kind === 'user'
    ? ref.kind === 'user' && ref.userId === principal.userId
    : ref.kind === 'agent' && ref.tokenId === principal.tokenId;
}

/**
 * How a denial is reported to the caller. When the principal has no access to the project at all,
 * the answer is "not found", so a caller cannot learn which projects exist. `invalid_request` is a
 * bug in the caller (unknown action, missing project id or requester), not a permission problem:
 * log it and answer as a server error. Everything else is "forbidden".
 */
export function denialStatus(
  reason: DenyReason,
): 'not_found' | 'forbidden' | 'invalid' {
  if (reason === 'not_a_member' || reason === 'project_not_in_token') {
    return 'not_found';
  }
  return reason === 'invalid_request' ? 'invalid' : 'forbidden';
}

/** Projects in which a principal may perform a project action: the filter for list and search queries. */
export type ProjectScope =
  { kind: 'all' } | { kind: 'projects'; projectIds: string[] };

/**
 * The projects in which `principal` may perform `action`, for filtering inside a query (search, lists)
 * instead of checking rows one by one. Agrees with {@link authorize} for every project id.
 */
export function projectScope(
  principal: Principal,
  action: ProjectAction,
): ProjectScope {
  const none: ProjectScope = { kind: 'projects', projectIds: [] };
  if (typeof action !== 'string' || !PROJECT_ACTIONS.includes(action)) {
    return none;
  }
  if (!isKnownPrincipal(principal)) return none;

  if (principal.kind === 'user') {
    if (!isRecord(principal.projectRoles)) return none;
    const min = PROJECT_ACTION_MIN_ROLE[action];
    const projectIds = Object.keys(principal.projectRoles).filter(
      (id) =>
        id !== '' &&
        isProjectRole(principal.projectRoles[id]) &&
        roleAtLeast(principal.projectRoles[id] as ProjectRole, min),
    );
    return { kind: 'projects', projectIds };
  }

  if (!isAgentAllowed(action) || !scopesAllow(principal, action)) return none;
  if (principal.projects === 'all') return { kind: 'all' };
  if (!Array.isArray(principal.projects)) return none;
  return {
    kind: 'projects',
    projectIds: [...new Set(principal.projects)].filter(
      (id) => typeof id === 'string' && id !== '',
    ),
  };
}
