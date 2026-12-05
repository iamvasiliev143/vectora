# Third-party skills intake

Official agent skills for the chosen stack, taken in on 2026-12-01 through the Vectora Kit intake procedure (`.agents/skills/skill-engineering/references/external-intake.md`): cloned at a pinned commit into a quarantine folder outside the repository, reviewed as text (license, scripts, hooks, MCP requirements, instructions, stack), nothing from them was run. Pinned skills live in `.agents/skills/<name>/` unchanged, with the source license file where the source has one, and are recorded in [`skills-lock.json`](../skills-lock.json) (source, commit, folder hash). Updating one means repeating the intake.

| Skill | Source @ commit | License | Decision | Reason |
| --- | --- | --- | --- | --- |
| `angular-developer` | `angular/angular` `skills/dev-skills/angular-developer` @ `99535e1` | MIT (Google) | pinned | Official, current Angular. Since Vectora Kit 3.0 it replaces the framework `angular` skill; this project pin wins over the copy in `.agents/vendor-skills.lock.json`. |
| `nestjs` | `nestjs/agent-skills` @ `530e2fc` | MIT | pinned, replaces the Vectora Kit `nestjs` skill | Official, written for NestJS 12. Mentions NestJS Observe — overridden by the telemetry invariant in `AGENTS.md`. |
| `nestjs-feature` | `nestjs/agent-skills` @ `530e2fc` | MIT | pinned | Endpoints with Zod / Standard Schema validation — matches `packages/contracts`. Its structure reference recommends Observe — overridden as above. |
| `nestjs-testing` | `nestjs/agent-skills` @ `530e2fc` | MIT | pinned | Vitest in ESM projects — matches the server setup. |
| `nestjs-data` | `nestjs/agent-skills` @ `530e2fc` | MIT | pinned | Drizzle is the chosen ORM; adding `@nestjs/drizzle` itself still needs an ADR. |
| `taiga-ui` | `taiga-family/skills` @ `81dfac3` | ISC per `package.json`; the source has no license file or copyright notice | pinned | Official Taiga UI skill. Links to `taiga-ui-setup`, which was rejected; `check:links` skips pinned skills. |
| `nestjs-production` | `nestjs/agent-skills` @ `530e2fc` | MIT | rejected | Wires the hosted NestJS Observe APM, tells the agent to push account linking (`npx @nestjs/observe link`) and to add the Observe MCP server — against local-first / opt-in telemetry and the MCP ADR. |
| `nestjs-auth` | `nestjs/agent-skills` @ `530e2fc` | MIT | deferred | Builds on `@nestjs/authentication` / `@nestjs/authorization`; spec Q7 chose an own module (argon2 + sessions + optional OIDC). Needs an ADR on the auth packages first. |
| `taiga-ui-setup` | `taiga-family/skills` @ `81dfac3` | ISC | rejected | `npx ng add` (npm is forbidden here) and `angular.json` (this is Nx), stale style paths, and its MCP step overwrites `.mcp.json` / `.codex/config.toml`. Taiga UI is already set up. |
| `taiga-ui-migration`, `angular-new-app` | — | — | not taken | Not needed now (no major migration, no new app). |
