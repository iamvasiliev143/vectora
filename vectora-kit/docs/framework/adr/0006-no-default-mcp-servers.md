# 0006. No MCP servers by default

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (removal of unused integrations; to be reviewed by the Security Council before acceptance)

## Context

The template shipped with GitHub and Notion MCP servers in `.mcp.json` and `.codex/config.toml` without an ADR, although the repository's own rule requires one for every MCP server. Nothing in the framework depends on them: generation, validation, Project Brain, councils and gates are local scripts; task cards, PRDs, ADRs and knowledge live in git. Each connected server adds its tool descriptions to every session (counter to [ADR 0002](0002-activation-profiles.md)) and is a trust boundary with a token to protect.

## Options

1. Keep both servers — agents can work with issues and Notion pages directly; extra context cost, a PAT to manage, a second source of truth (Notion).
2. Keep only GitHub MCP — duplicates the `gh` CLI with a larger tool surface.
3. No servers by default; GitHub through the `gh` CLI; ready-made opt-in snippets for projects that need a server.

## Decision

Option 3. `.mcp.json` and `.codex/config.toml` are empty; `enabledMcpjsonServers` and `GITHUB_PAT` are removed; agents use `gh` for GitHub; [integrations/mcp.md](../../../integrations/mcp.md) keeps opt-in snippets and the connection procedure. MCP remains a product topic (`mcp-engineer`, MCP skills and workflow).

## Consequences

Smaller context per session and no tokens to manage by default. A project that plans in GitHub Projects or Notion and wants agents to move cards adds the corresponding server through the MCP integration workflow and its own ADR.
