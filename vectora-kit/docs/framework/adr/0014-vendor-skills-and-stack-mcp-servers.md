# 0014. Official framework skills and MCP servers by project stack

Status: accepted
Date: 2026-12-04
Deciders: repository owner; council: not convened, by the owner's waiver ([below](#owner-waiver)). Independent review: `security-reviewer`, 2026-12-04, PASS with conditions; the conditions are resolved in this text.
Refines: [0006](0006-no-default-mcp-servers.md)

## Context

The framework wrote its own skills for Angular, NestJS and React and had none for Next.js or Svelte. Several framework vendors now publish skills in the open `SKILL.md` format and MCP servers for coding agents. Their content follows the framework release by release, which our own skills cannot.

Third-party skills already have an intake path: quarantine, review, then a pin in `skills-lock.json` with a folder hash ([external intake](../../../../.agents/skills/skill-engineering/references/external-intake.md)). But that file is a project seed: it is created once and never updated. A skill shipped by the framework and recorded only there would reach installed projects without a record, and `agents:check` would reject it.

MCP servers are off by default ([ADR 0006](0006-no-default-mcp-servers.md)), and every new server needs an ADR. A project that adopts Angular or Next.js has to find, review and wire the vendor's server by hand.

## Options

1. **Ship vendor skills in the framework with a framework lock file; `init` seeds the vendor MCP servers for the detected stack.** Reviewed once by the framework, updated with framework releases, no network at install time.
2. **Fetch at `init` by stack.** Matches the project's framework version exactly, but needs network access and a downloader at install time (the tooling has no dependencies), and each project trusts whatever the vendor publishes that day.
3. **Adapt.** Rewrite the vendor skills in our format. They stop being official and stop following the framework.

## Decision

Option 1.

**Skills.**
- Official skills are taken in as is through the external intake and recorded in `.agents/vendor-skills.lock.json`: source, path, commit, folder hash, license file, `stack` and `agents`. License notices are kept in `.agents/vendor-licenses/`. Both are managed files, updated by `vectora-kit update`.
- Scope: JavaScript and TypeScript frameworks. Mobile development (Expo, React Native, Flutter, Android, iOS) is out of scope for now.
- Only the vendor's own repositories count as official. A skill is rejected when it installs packages or tools the project has not chosen, downloads and runs unpinned code, pre-approves tool permissions, needs a paid service, or acts outside the project. The [intake report](../vendor-skills.md) lists every decision.
- A vendor skill is linked (`skills:link`) only when the project's `vectora-kit.yml` stack names one of its `stack` values, so an Angular project does not load Next.js descriptions. It is validated in its own format plus the folder hash, like a project pin.
- A project pin in `skills-lock.json` wins over a vendor entry of the same name; `update` never writes into a pinned folder.
- Vendor skills replace the framework's `angular` skill. The framework's `nestjs` skill stays next to the vendor's `nestjs-feature` and `nestjs-testing`: the vendor's `nestjs` was rejected. `react` stays: there is no official React skill.
- The repository's rules come first ([third-party instructions](../../../../policies/agent-safety.md#third-party-instructions)): an agent does not follow a vendor skill that installs skills or packages outside the intake, runs unpinned code, signs up to a service or writes `.env`, runs unattended past a human approval point or against a shared or deployed environment, or writes outside the project. The instructions of this kind that remain in accepted skills are listed in the [intake report](../vendor-skills.md#accepted-with-conflicting-instructions).

**MCP servers.** `vectora-kit init` writes the servers for the detected stack into the seeded `.mcp.json` and `.codex/config.toml`:

| Stack | Server | Transport | Notes |
| --- | --- | --- | --- |
| `angular` | `angular-cli` | `npx --no ng mcp --read-only` | The project's own Angular CLI, never downloaded; read-only tools |
| `nextjs` | `next-devtools` | `npx -y next-devtools-mcp@0.4.2`, `NEXT_TELEMETRY_DISABLED=1` | Pinned version; reads the dev server's `/_next/mcp` (Next.js 16+); usage telemetry off |
| `svelte` | `svelte` | HTTP `https://mcp.svelte.dev/mcp` | Documentation and autofixer; nothing runs locally. **Written disabled**: the project enables it by hand |

- No server needs a token in a file. Claude Code asks before it starts a server from a project `.mcp.json`; the installer does not add them to `enabledMcpjsonServers`. In a trusted project Codex starts the servers in `.codex/config.toml` without a per-server prompt; the file says so, and the project removes what it does not want.
- The Svelte server receives component source code, so code leaves the machine. It is written disabled, with that reason: under `$disabled` in `.mcp.json` and commented out in `.codex/config.toml`.
- `init --no-mcp` keeps the empty files of ADR 0006. Without a matching stack nothing changes.
- `update` never touches `.mcp.json` (a seed). Existing projects add a server from the snippets in [integrations/mcp.md](../../../integrations/mcp.md).
- NestJS, React and Vue have no official development server; nothing is added for them.

## Security assessment

By [`mcp-security`](../../../../.agents/skills/mcp-security/SKILL.md), from the independent review of 2026-12-04.

| Server | Provenance | Permissions | Behaviour and egress | Decision |
| --- | --- | --- | --- | --- |
| `angular-cli` | The project's own `@angular/cli`; `npx --no` never downloads | `--read-only`: documentation, best practices, project list, migration plan | Runs locally, as the project's CLI | Enabled |
| `next-devtools` | `next-devtools-mcp` 0.4.2 on npm, published by Vercel; only the top-level package is pinned (`npx -y` has no lockfile, so transitive versions within their ranges may change); no install scripts | Next.js documentation; errors and routes of the running dev server | Writes `~/.next-devtools-mcp/`; telemetry disabled; its `browser_eval` tool suggests `npm install -g agent-browser`, which agents do not follow ([third-party instructions](../../../../policies/agent-safety.md#third-party-instructions)) | Enabled; version bumped only through the intake |
| `svelte` | Remote endpoint of the Svelte team, no authentication | Documentation; autofixer | Receives component source code | Disabled by default; the project enables it |

Accepted residual risks: drift of `next-devtools-mcp` transitive dependencies; a remote server's behaviour can change without a version.

## Owner waiver

[Agent safety](../../../../policies/agent-safety.md) requires the Security Council for a new MCP server. For the three servers above, the owner waived the council on 2026-12-04: the servers come from the frameworks' own vendors, none needs a token, the only local download is pinned, the server that sends code out is disabled by default, and the independent security review found no critical or high issue. Any other server still goes through the council.

## Consequences

- Projects on these stacks get the vendor's current guidance and tools without manual setup; skills update with the framework.
- Each linked skill and each server adds descriptions to every session; the largest set is Next.js (3 skills).
- The framework package grows by about 0.4 MB of text.
- Vendor content changes only through a new intake; local edits fail `agents:check` on the folder hash.
- Remote servers are trust boundaries operated by the vendors. `next-devtools-mcp` is a new package in the project's toolchain, pinned here and bumped through the intake.
- To check after the first live runs on a Next.js project: whether `next-cache-components-optimizer` and `next-partial-prefetching-optimizer` keep to human approval points and local rigs despite their unattended instructions; if not, link them only on request.
- Reversal: empty `.agents/vendor-skills.lock.json` and its skill folders, restore the framework skills, and return `projectSeeds` to the empty defaults.
