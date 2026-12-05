# Official framework skills — intake report

Intake of vendor skills shipped with Vectora Kit ([ADR 0014](adr/0014-vendor-skills-and-stack-mcp-servers.md)), done by the procedure in [external intake](../../../.agents/skills/skill-engineering/references/external-intake.md). Pins (commit, folder hash, license file) are in [.agents/vendor-skills.lock.json](../../../.agents/vendor-skills.lock.json); license notices in `.agents/vendor-licenses/`. The skills are listed in the [skill catalog](../catalog/skills.md#official-framework-skills).

Date: 2026-12-04. Scope: JavaScript and TypeScript frameworks; mobile development is out of scope for now. Only the vendors' own repositories; community collections were not considered. Approved by: the repository owner, with ADR 0014 (accepted 2026-12-04). Revised after the security review of the intake: two skills removed, the conflicting instructions of the rest listed below.

## Sources

| Source | Commit | License | Stack | Taken | Rejected |
| --- | --- | --- | --- | ---: | ---: |
| `angular/skills` | `a82dec7` | MIT: `angular/skills` has no license file of its own; it is built from `skills/dev-skills/` of `angular/angular` at `d4133ca` (its `BUILD_INFO`), whose MIT `LICENSE` is the notice kept here, byte for byte | `angular` | 1 | 1 |
| `nestjs/agent-skills` | `530e2fc` | MIT | `nestjs` | 2 | 4 |
| `vercel/next.js` (`skills/`) | `0b5feee` | MIT | `nextjs` | 3 | 4 |
| `sveltejs/ai-tools` | `5c3ad9b` | MIT | `svelte` | 1 | 2 |

No skill that was taken in has hooks or scripts. React (the React team publishes no skills) and Vue have no official sources.

## Rejected

| Skill | Source | Reason |
| --- | --- | --- |
| `angular-new-app` | `angular/skills` | Scaffolds a new application and installs the CLI globally |
| `nestjs-auth`, `nestjs-data`, `nestjs-production` | `nestjs/agent-skills` | Prescribe packages (`@nestjs/authentication`, `@nestjs/drizzle` with `drizzle-orm@rc`, `@nestjs/observe`): a dependency choice that needs a project ADR |
| `nestjs` | `nestjs/agent-skills` | Scaffolds with the unpinned `npx @nestjs/cli new`, and sets up `@nestjs/observe`, a vendor service, running `npx @nestjs/observe link` in the background, which writes keys into `.env`. The framework's own `nestjs` skill stays |
| `next-dev-loop` | `vercel/next.js` | Requires `npm i -g agent-browser@latest` |
| `next-bundle-optimizer` | `vercel/next.js` | Installs a missing skill from `canary` with `npx skills add` without asking, and writes to `/tmp`, outside the project |
| `next-cache-components-adoption` | `vercel/next.js` | Tells the agent it needs no permission to install `next-dev-loop` |
| `next-partial-prefetching-adoption` | `vercel/next.js` | Built on `next-dev-loop` |
| `svelte-code-writer` | `sveltejs/ai-tools` | Runs the unpinned `npx @sveltejs/mcp` CLI; the same tools come through the Svelte MCP server |
| `svelte-mcp-feedback` | `sveltejs/ai-tools` | Drafts issues for the vendor's autofixer: outside the project |

## Accepted with conflicting instructions

The skills are kept byte for byte, so these instructions stay in them. They are overridden by the [agent safety policy](../../../policies/agent-safety.md#third-party-instructions): an agent does not follow them and reports them when they come up.

| Skill | Instruction | What applies instead |
| --- | --- | --- |
| `angular-developer` | Creates a new application with `npx @angular/cli@latest new` or `@<version>` when no CLI is installed (`SKILL.md` step 1–3) | Scaffolding a new application is a human's decision; in an existing project the project's own CLI is used |
| `angular-developer` | `references/mcp.md` configures `npx @angular/cli mcp` without a version and without `--read-only` | The server `init` writes: `npx --no ng mcp --read-only` ([vectora-kit/integrations/mcp.md](../../integrations/mcp.md#servers-for-the-project-stack)) |
| `next-performance` | Offers to install `next-bundle-optimizer` with `npx skills add` (it asks first) | Skills come only through the intake; `next-bundle-optimizer` was rejected above |
| `next-cache-components-optimizer`, `next-partial-prefetching-optimizer` | Run unattended and "don't stop to ask"; the verification rig may be a CI or staging container or a preview deploy | Human approval points still apply; the rig is local (`next build && next start`), never a shared or deployed environment |
| `next-cache-components-optimizer` | Suggests `npx @next/codemod upgrade` when the project is below the required Next.js version | A framework upgrade is a task of its own with the project's approval |

## Updating

Re-run the intake at a newer commit: quarantine, review the diff of each skill against the table above, replace the folders, recompute the hashes, update this report.
