# @vectora-os/contracts

Zod schemas and constants shared by the server, the web app and MCP clients (REST DTOs, MCP tool schemas). Apache-2.0.

- Constants the web app needs (cookie and header names, password limits, the project key rule and field limits) live in zod-free modules (`auth-constants.ts`, `project-constants.ts`, `project-roles.ts`), so the browser bundle takes them without the schemas.
- The package is marked `"sideEffects": false` for bundlers: importing a module only for its side effects would be dropped in the web build. Keep modules free of top-level side effects; anything that must register itself (for example an OpenAPI registry) has to be called explicitly. Node and the server build ignore the flag.

## Running unit tests

Run `nx test contracts` to execute the unit tests via [Vitest](https://vitest.dev/).
