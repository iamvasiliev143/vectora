// SPDX-License-Identifier: Apache-2.0
import {
  AddMemberRequest,
  CreateProjectRequest,
  ProjectKey,
  UpdateMemberRequest,
  UpdateProjectRequest,
} from './projects.js';

describe('project contracts', () => {
  it('accepts keys of 2–10 capitals and digits starting with a letter', () => {
    for (const key of ['VX', 'ABC123', 'A1', 'ABCDEFGHIJ']) {
      expect(ProjectKey.safeParse(key).success).toBe(true);
    }
  });

  it('refuses every other key, the "*" wildcard included', () => {
    for (const key of [
      '*',
      'vx',
      'V',
      '1AB',
      'ABCDEFGHIJK',
      'A-B',
      'A B',
      '',
    ]) {
      expect(ProjectKey.safeParse(key).success).toBe(false);
    }
  });

  it('creates with an empty description by default and an optional owner email', () => {
    expect(
      CreateProjectRequest.parse({ key: 'VX', name: ' Vectora ' }),
    ).toEqual({
      key: 'VX',
      name: 'Vectora',
      description: '',
    });
    expect(
      CreateProjectRequest.safeParse({
        key: 'VX',
        name: 'x',
        ownerEmail: 'nope',
      }).success,
    ).toBe(false);
  });

  it('updates need a version and something to change', () => {
    expect(UpdateProjectRequest.safeParse({ name: 'x' }).success).toBe(false);
    expect(UpdateProjectRequest.safeParse({ expectedVersion: 1 }).success).toBe(
      false,
    );
    expect(
      UpdateProjectRequest.safeParse({ name: 'x', expectedVersion: 0 }).success,
    ).toBe(false);
    expect(
      UpdateProjectRequest.safeParse({ description: '', expectedVersion: 3 })
        .success,
    ).toBe(true);
  });

  it('members get one of the four roles', () => {
    expect(
      AddMemberRequest.safeParse({ email: 'a@b.test', role: 'admin' }).success,
    ).toBe(false);
    expect(
      UpdateMemberRequest.safeParse({ role: 'maintainer', expectedVersion: 2 })
        .success,
    ).toBe(true);
  });
});
