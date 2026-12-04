// SPDX-License-Identifier: AGPL-3.0-only
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  IDEMPOTENCY_KEY_HEADER,
  PROJECT_ROLES,
  type CreateProjectRequest,
  type ProjectMember,
  type ProjectSummary,
  type UpdateProjectRequest,
} from '@vectora-os/contracts';
import { firstValueFrom } from 'rxjs';

const API = '/api/projects';

const isString = (v: unknown): v is string => typeof v === 'string';
const isVersion = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0;

/**
 * A project from a response, with only the contract's fields. Types come from `packages/contracts`;
 * the zod schemas stay out of the browser bundle, so the shape is checked by hand.
 */
export function projectSummary(value: unknown): ProjectSummary {
  const p = value as Partial<ProjectSummary> | null;
  if (
    !isString(p?.id) ||
    !isString(p.key) ||
    !isString(p.name) ||
    !isString(p.description) ||
    !isVersion(p.version) ||
    !isString(p.updatedAt)
  ) {
    throw new Error('Unexpected project in the response');
  }
  return {
    id: p.id,
    key: p.key,
    name: p.name,
    description: p.description,
    version: p.version,
    updatedAt: p.updatedAt,
  };
}

export function projectMember(value: unknown): ProjectMember {
  const m = value as Partial<ProjectMember> | null;
  if (
    !isString(m?.userId) ||
    !isString(m.email) ||
    !PROJECT_ROLES.includes(m.role as ProjectMember['role']) ||
    !isVersion(m.version)
  ) {
    throw new Error('Unexpected member in the response');
  }
  return {
    userId: m.userId,
    email: m.email,
    role: m.role as ProjectMember['role'],
    version: m.version,
  };
}

function list<T>(body: unknown, field: string, item: (v: unknown) => T): T[] {
  const items = (body as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(items)) throw new Error(`Unexpected ${field} response`);
  return items.map(item);
}

const one = (body: unknown) =>
  projectSummary((body as { project?: unknown } | null)?.project);

/** An idempotency key: 122 random bits as a UUID v4, also over plain HTTP (no `randomUUID`). */
export function newIdempotencyKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * One key per intended change (VX-ADR-33). Sending the same body again (a retry after a timeout or
 * a lost connection) reuses the key, so the server applies it at most once; a changed body gets a
 * new key, because the same key with another body is refused (`IDEMPOTENCY_CONFLICT`).
 */
export class IdempotentAttempt {
  private body: string | undefined;
  private key = '';

  keyFor(body: unknown): string {
    const json = JSON.stringify(body);
    if (json !== this.body) {
      this.body = json;
      this.key = newIdempotencyKey();
    }
    return this.key;
  }

  /** After a success: the next change is a new one. */
  done(): void {
    this.body = undefined;
  }
}

/** Projects REST API (VX-92), sessions only; CSRF comes from `withXsrfConfiguration`. */
@Injectable({ providedIn: 'root' })
export class ProjectsApi {
  private readonly http = inject(HttpClient);

  async list(): Promise<ProjectSummary[]> {
    const body = await firstValueFrom(this.http.get(API));
    return list(body, 'projects', projectSummary);
  }

  async get(projectId: string): Promise<ProjectSummary> {
    return one(await firstValueFrom(this.http.get(this.url(projectId))));
  }

  async members(projectId: string): Promise<ProjectMember[]> {
    const body = await firstValueFrom(
      this.http.get(`${this.url(projectId)}/members`),
    );
    return list(body, 'members', projectMember);
  }

  async create(
    request: CreateProjectRequest,
    idempotencyKey: string,
  ): Promise<ProjectSummary> {
    return one(
      await firstValueFrom(
        this.http.post(API, request, { headers: this.headers(idempotencyKey) }),
      ),
    );
  }

  async update(
    projectId: string,
    request: UpdateProjectRequest,
    idempotencyKey: string,
  ): Promise<ProjectSummary> {
    return one(
      await firstValueFrom(
        this.http.patch(this.url(projectId), request, {
          headers: this.headers(idempotencyKey),
        }),
      ),
    );
  }

  private url(projectId: string): string {
    return `${API}/${encodeURIComponent(projectId)}`;
  }

  private headers(idempotencyKey: string): HttpHeaders {
    return new HttpHeaders({ [IDEMPOTENCY_KEY_HEADER]: idempotencyKey });
  }
}
