// SPDX-License-Identifier: Apache-2.0
import { z } from 'zod';
import { Email } from './auth.js';
import { ProjectSummary } from './mcp/project-get.js';
import { PROJECT_ROLES } from './project-roles.js';

/**
 * Projects and their members (VX-92; roles VX-ADR-11 / VX-ADR-31; identity and versions VX-ADR-33).
 * Every mutation carries the `Idempotency-Key` header and, when it changes an existing record,
 * `expectedVersion`.
 */

/** Header of every REST mutation of domain data (VX-ADR-33). */
export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key';
/** Set on a response that repeats the stored result of an earlier request with the same key. */
export const IDEMPOTENT_REPLAYED_HEADER = 'idempotent-replayed';

export const ProjectRole = z.enum(PROJECT_ROLES);
export type ProjectRole = z.infer<typeof ProjectRole>;

/**
 * Human key of a project, used in issue keys such as `VX-12`: 2–10 characters, a capital letter
 * first, then capitals and digits. Set at creation and never changed. `'*'` is not a key.
 */
export const ProjectKey = z
  .string()
  .trim()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, {
    message: 'Key: 2–10 capital letters or digits, starting with a letter',
  });

export const ProjectName = z.string().trim().min(1).max(200);
export const ProjectDescription = z.string().trim().max(5000);
export const ExpectedVersion = z.number().int().positive();

export { ProjectSummary } from './mcp/project-get.js';

/** `POST /api/projects` (instance admin). The owner defaults to the caller. */
export const CreateProjectRequest = z.object({
  key: ProjectKey,
  name: ProjectName,
  description: ProjectDescription.default(''),
  ownerEmail: Email.optional(),
});
export type CreateProjectRequest = z.infer<typeof CreateProjectRequest>;

/** `PATCH /api/projects/:projectId` (owner). */
export const UpdateProjectRequest = z
  .object({
    name: ProjectName.optional(),
    description: ProjectDescription.optional(),
    expectedVersion: ExpectedVersion,
  })
  .refine((r) => r.name !== undefined || r.description !== undefined, {
    message: 'Nothing to change',
  });
export type UpdateProjectRequest = z.infer<typeof UpdateProjectRequest>;

export const ProjectResponse = z.object({ project: ProjectSummary });
export type ProjectResponse = z.infer<typeof ProjectResponse>;

export const ProjectListResponse = z.object({
  projects: z.array(ProjectSummary),
});
export type ProjectListResponse = z.infer<typeof ProjectListResponse>;

export const ProjectMember = z.object({
  userId: z.uuid(),
  email: z.string(),
  role: ProjectRole,
  version: z.number().int().positive(),
});
export type ProjectMember = z.infer<typeof ProjectMember>;

export const ProjectMemberListResponse = z.object({
  members: z.array(ProjectMember),
});
export type ProjectMemberListResponse = z.infer<
  typeof ProjectMemberListResponse
>;

export const ProjectMemberResponse = z.object({ member: ProjectMember });
export type ProjectMemberResponse = z.infer<typeof ProjectMemberResponse>;

/** `POST /api/projects/:projectId/members` (owner; an instance admin may add an owner). */
export const AddMemberRequest = z.object({
  email: Email,
  role: ProjectRole,
});
export type AddMemberRequest = z.infer<typeof AddMemberRequest>;

/** `PATCH /api/projects/:projectId/members/:userId` (owner; an instance admin may make an owner). */
export const UpdateMemberRequest = z.object({
  role: ProjectRole,
  expectedVersion: ExpectedVersion,
});
export type UpdateMemberRequest = z.infer<typeof UpdateMemberRequest>;

/** Machine-readable `code` in the error body of a refused mutation. */
export const MUTATION_ERROR_CODES = [
  'IDEMPOTENCY_KEY_REQUIRED',
  'IDEMPOTENCY_CONFLICT',
  'VERSION_CONFLICT',
  'PROJECT_KEY_TAKEN',
  'USER_NOT_FOUND',
  'ALREADY_MEMBER',
  'LAST_OWNER',
] as const;
export type MutationErrorCode = (typeof MUTATION_ERROR_CODES)[number];
