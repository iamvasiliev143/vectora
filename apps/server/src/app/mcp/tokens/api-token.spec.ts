// SPDX-License-Identifier: AGPL-3.0-only
import { authorize } from '@vectora-os/authz';
import { toAgentPrincipal } from './api-token.js';

describe('toAgentPrincipal', () => {
  it('keeps the token id, scopes and project list', () => {
    expect(
      toAgentPrincipal({
        tokenId: 't1',
        scopes: ['mcp:read'],
        projectIds: ['demo', 'other'],
      }),
    ).toEqual({
      kind: 'agent',
      tokenId: 't1',
      scopes: ['mcp:read'],
      projects: ['demo', 'other'],
    });
  });

  it("turns ['*'] into every project", () => {
    const agent = toAgentPrincipal({
      tokenId: 't1',
      scopes: ['mcp:read'],
      projectIds: ['*'],
    });
    expect(agent.projects).toBe('all');
    expect(
      authorize(agent, { action: 'project.read', projectId: 'any' }).allowed,
    ).toBe(true);
  });

  it('a project literally named "*" is not a wildcard in authorize', () => {
    const agent = toAgentPrincipal({
      tokenId: 't1',
      scopes: ['mcp:read'],
      projectIds: ['demo'],
    });
    expect(
      authorize(agent, { action: 'project.read', projectId: '*' }).allowed,
    ).toBe(false);
  });
});
