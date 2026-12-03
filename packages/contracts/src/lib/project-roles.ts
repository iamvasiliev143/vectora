// SPDX-License-Identifier: Apache-2.0
/**
 * Project roles, lowest first (VX-ADR-11); each includes the actions of the roles before it
 * (VX-ADR-31). Free of zod so `packages/authz` and the web app can use it as a plain list.
 */
export const PROJECT_ROLES = [
  'viewer',
  'member',
  'maintainer',
  'owner',
] as const;

export type ProjectRoleName = (typeof PROJECT_ROLES)[number];
