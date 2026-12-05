# Integrations

How the framework connects to agent runtimes, CI, trackers and tools. A new integration (MCP server, SaaS, CI system) requires an ADR; no MCP servers are connected by default ([ADR 0006](../docs/framework/adr/0006-no-default-mcp-servers.md)).

| Integration | Purpose |
| --- | --- |
| [Agent runtimes](agent-runtimes.md) | How Claude Code and Codex load agents, skills and the preamble |
| [GitHub](github.md) | Issues, Projects, PRs, branch protection, CODEOWNERS via the `gh` CLI |
| [CI](ci.md) | Running quality gates in GitHub Actions |
| [Notion](notion.md) | Optional: product and planning pages via an opt-in MCP server |
| [MCP](mcp.md) | Connecting and building MCP servers safely |
