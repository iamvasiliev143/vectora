# MCP

No MCP servers are connected by default ([ADR 0006](../docs/framework/adr/0006-no-default-mcp-servers.md)): the framework's tooling is local scripts, and GitHub is reached through the `gh` CLI. The exception is the official server of a framework the project uses: `vectora-kit init` adds it for the detected stack ([ADR 0014](../docs/framework/adr/0014-vendor-skills-and-stack-mcp-servers.md), below). [.mcp.json](../../.mcp.json) (Claude Code) and [.codex/config.toml](../../.codex/config.toml) (Codex) stay in sync.

## Servers for the project stack

`init` writes these into the seeded `.mcp.json` and `.codex/config.toml` when it detects the stack; `init --no-mcp` skips them. `update` does not touch the files, so an existing project copies the snippet it needs. Claude Code asks before it starts a server from a project `.mcp.json`; in a trusted project Codex starts the servers in `.codex/config.toml` without a per-server prompt, so remove the ones you do not want. The security assessment of each server is in [ADR 0014](../docs/framework/adr/0014-vendor-skills-and-stack-mcp-servers.md#security-assessment).

| Stack | Server | What it gives agents | Runs |
| --- | --- | --- | --- |
| `angular` | `angular-cli` | Best practices, documentation search, project list, OnPush/zoneless migration plan (read-only tools) | The project's own Angular CLI |
| `nextjs` | `next-devtools` | Next.js documentation, errors and routes of the running dev server (`/_next/mcp`, Next.js 16+) | `next-devtools-mcp`, pinned; usage telemetry off (`NEXT_TELEMETRY_DISABLED=1`); writes `~/.next-devtools-mcp/` |
| `svelte` | `svelte` | Svelte 5 and SvelteKit documentation, autofixer | Remote, `mcp.svelte.dev`. **Disabled by default:** the autofixer receives your component source code. `init` writes it under `$disabled` in `.mcp.json` and commented out in `.codex/config.toml`; move it into `mcpServers` and uncomment it to enable |

```json
{
  "mcpServers": {
    "angular-cli": { "command": "npx", "args": ["--no", "ng", "mcp", "--read-only"] },
    "next-devtools": { "command": "npx", "args": ["-y", "next-devtools-mcp@0.4.2"], "env": { "NEXT_TELEMETRY_DISABLED": "1" } },
    "svelte": { "type": "http", "url": "https://mcp.svelte.dev/mcp" }
  }
}
```

```toml
[mcp_servers.angular-cli]
command = "npx"
args = ["--no", "ng", "mcp", "--read-only"]

[mcp_servers.next-devtools]
command = "npx"
args = ["-y", "next-devtools-mcp@0.4.2"]
env = { NEXT_TELEMETRY_DISABLED = "1" }

[mcp_servers.svelte]
url = "https://mcp.svelte.dev/mcp"
```

NestJS, React and Vue have no official development server; mobile stacks are out of scope for now. Agent tools follow the repository's rules ([third-party instructions](../../policies/agent-safety.md#third-party-instructions)): no server lifts the ADR requirement for new dependencies, and a tool's advice to install something globally is not followed.

## Connecting a server

1. Run the [MCP integration workflow](../workflows/mcp-integration.md).
2. Assess provenance, permissions, behaviour and context cost with [`mcp-security`](../../.agents/skills/mcp-security/SKILL.md) and the [MCP review checklist](../checklists/mcp-review.md). Every server adds its tool descriptions to each session.
3. Security Council recommendation, ADR accepted by a human.
4. Add the server to both config files; list it in `enabledMcpjsonServers` in [.claude/settings.json](../../.claude/settings.json); document any environment variable in [.env.example](../../.env.example) (name only, never a value).
5. Grant it to agents explicitly (`agent-engineer`); read-only by default.

## Opt-in servers

Ready-made snippets for servers a project may choose to add. Use them only after step 3.

GitHub (when `gh` is not enough, e.g. agents must move cards in GitHub Projects):

```json
{ "mcpServers": { "github": { "type": "http", "url": "https://api.githubcopilot.com/mcp/", "headers": { "Authorization": "Bearer ${GITHUB_PAT}" } } } }
```

```toml
[mcp_servers.github]
url = "https://api.githubcopilot.com/mcp/"
bearer_token_env_var = "GITHUB_PAT"
```

`GITHUB_PAT` — a fine-grained token with minimal permissions on the required repositories, set in the environment.

Notion (when the team plans in Notion — see [Notion](notion.md)):

```json
{ "mcpServers": { "notion": { "type": "http", "url": "https://mcp.notion.com/mcp" } } }
```

```toml
[mcp_servers.notion]
url = "https://mcp.notion.com/mcp"
```

OAuth happens on the first request; the human chooses the workspace scope.

## Building a server

Use [`mcp-server-development`](../../.agents/skills/mcp-server-development/SKILL.md) (`ai-engineer`). A natural candidate is an MCP server over Project Brain (`npm run brain -- query --json`) — see the [roadmap](../docs/roadmap.md).

## Register

| Server | Purpose | Permissions | ADR |
| --- | --- | --- | --- |
| Stack servers (Angular CLI, Next.js DevTools, Svelte) | Framework tools for the detected stack, seeded by `init` | Per server, above; Angular read-only | [0014](../docs/framework/adr/0014-vendor-skills-and-stack-mcp-servers.md) |
