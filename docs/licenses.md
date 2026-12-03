# Dependency licenses

Every pull request checks the licenses of the dependencies of every workspace package (root, `apps/*`, `packages/*`) against [tools/licenses/policy.json](../tools/licenses/policy.json) (task VX-42; licensing decision: spec v0.4 Q1 — AGPL-3.0 for the server, web and CLI, Apache-2.0 for `packages/contracts`, SDKs, examples and skills).

```bash
pnpm licenses:check   # the check CI runs
pnpm licenses:test    # tests of the checker itself
```

## Rules

| Scope | What it covers | Allowed |
| --- | --- | --- |
| `prod` | everything reachable through production dependencies (what ships in the image) | permissive only: MIT, MIT-0, Apache-2.0, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, CC0-1.0, Unlicense, Zlib |
| `dev` | packages used only to build and test | `prod` plus MPL-2.0, CC-BY-4.0, WTFPL, Python-2.0 |
| `apache:<package>` | the production tree of every workspace package licensed Apache-2.0 together with the workspace packages it depends on (`--filter <name>...`), and the licenses of those workspace packages | permissive only; no AGPL workspace code |

- License expressions follow SPDX: `A OR B` passes when one side is allowed, `A AND B` only when both are.
- Anything else fails: copyleft (GPL, AGPL, LGPL, MPL in production), source-available licenses (BUSL, SSPL, Elastic, Commons Clause, FSL), `UNLICENSED`, and unknown or missing licenses.
- A workspace package without a `license` field is under the root license, AGPL-3.0-only. That is why an Apache-2.0 package cannot depend on it.
- Only installed packages are checked: CI on Linux checks the Linux variants of platform-specific packages.

## License headers in our own code

Every `.ts`/`.js`/`.mjs`/`.mts` file in an Nx project starts with `// SPDX-License-Identifier: <license>` (after a shebang, if there is one), where `<license>` is the `license` field of the nearest `package.json` that has one — so a package's files follow the package (task VX-40). The ESLint rule `spdx/header` ([tools/spdx/spdx-header.mjs](../tools/spdx/spdx-header.mjs)) enforces it in every project's `lint`:

```bash
pnpm nx lint <project> --fix   # add or correct the headers
pnpm spdx:test                 # tests of the rule itself
```

A new package sets `license` in its `package.json`; without it, it falls back to the workspace root (AGPL-3.0-only).

Angular templates and styles (`.html`, `.less` in `apps/web`) carry no SPDX header: the package's `license` field and its LICENSE cover them (product owner decision of 03.12.2026, VX-40). Only the source files listed above are checked.

## When the check fails

The output names the package, version and reason, and suggests `pnpm why <package>` to see who pulls it in. Then:

1. **Replace the dependency** with one under an allowed license, if there is one. This is the default.
2. **Unknown or wrong license metadata** (no `license` field, a typo): read the package's LICENSE file. If it really is an allowed license, add an exception to `policy.json`:
   ```json
   { "package": "union", "version": "0.5.0", "license": "MIT", "reason": "…", "approvedBy": "VX-…" }
   ```
   An exception covers that exact version only; an update must be checked again. An exception that matches nothing is reported as a warning — remove it.
3. **Changing the allowlist** is a licensing decision: it goes through an ADR and the product owner. `policy.json` has a code owner in `.github/CODEOWNERS`, so every change to it needs a human review.
