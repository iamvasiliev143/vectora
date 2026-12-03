// SPDX-License-Identifier: AGPL-3.0-only
import { canonicalJson } from './idempotency.service.js';

describe('canonicalJson', () => {
  it('ignores key order at every level, so equal requests hash equally', () => {
    expect(
      canonicalJson({ b: 1, a: { d: [2, { y: 1, x: 2 }], c: null } }),
    ).toBe(canonicalJson({ a: { c: null, d: [2, { x: 2, y: 1 }] }, b: 1 }));
  });

  it('keeps array order and value differences', () => {
    expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1]));
    expect(canonicalJson({ a: 1 })).not.toBe(canonicalJson({ a: '1' }));
    expect(canonicalJson(null)).toBe('null');
  });
});
