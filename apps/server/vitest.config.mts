// SPDX-License-Identifier: AGPL-3.0-only
import { configDefaults, defineConfig } from 'vitest/config';

// `vitest --mode integration` (the `integration` target, VX-54) runs only the Testcontainers
// specs (`*.integration.spec.ts`); `test` runs everything else and needs no Docker.
const INTEGRATION = '**/*.integration.{test,spec}.?(c|m)[jt]s?(x)';

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/server',
  test: {
    name: 'server',
    watch: false,
    globals: true,
    environment: 'node',
    // Tests set up their own queue/database; a developer's shell must not leak in
    // (AppModule reads ROLE and DATABASE_URL when it is imported).
    env: { ROLE: '', DATABASE_URL: '' },
    include:
      mode === 'integration'
        ? [`{src,tests}/${INTEGRATION}`]
        : ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude:
      mode === 'integration'
        ? configDefaults.exclude
        : [...configDefaults.exclude, INTEGRATION],
    passWithNoTests: true,
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
