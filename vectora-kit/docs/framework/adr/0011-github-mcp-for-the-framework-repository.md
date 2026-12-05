# 0011. GitHub MCP for the framework repository, not for projects

Status: accepted
Date: 2026-12-02
Deciders: repository owner; council: not convened (the owner's request; the same server and token handling as the organization's `core` repository)
Refines: [0006](0006-no-default-mcp-servers.md)

## Context

[ADR 0006](0006-no-default-mcp-servers.md) keeps `.mcp.json` and `.codex/config.toml` empty, and agents reach GitHub through the `gh` CLI. Those two files serve two purposes at once. They configure this repository, and they are also seed files that `vectora-kit init` copies into every new project. So any server added for maintaining the framework would also be installed into projects.

The maintainers want agents working on this repository to open pull requests and read checks through the GitHub MCP server, without installing `gh`. The organization's `core` repository already does this with a project `.mcp.json`: an HTTP server at `https://api.githubcopilot.com/mcp/`, authorized with `Bearer ${GITHUB_PAT}` from the environment.

## Options

1. **Keep ADR 0006 as it is.** Maintainers connect the server in their personal Claude Code configuration. It works, but each maintainer and each runtime is set up by hand, and nothing is reviewed.
2. **Add the server to the repository files and keep shipping them as seeds.** Every new project would then get a GitHub MCP server and need a token, which contradicts ADR 0006.
3. **Separate the two roles.** The repository files configure the framework repository. The installer writes fixed empty defaults into projects.

## Decision

Option 3.

- **The repository's own servers.** `.mcp.json` and `.codex/config.toml` of this repository declare the GitHub MCP server:
  - an HTTP server at `https://api.githubcopilot.com/mcp/`;
  - the token comes only from the `GITHUB_PAT` environment variable, through `${GITHUB_PAT}` and `bearer_token_env_var`;
  - `.claude/settings.json` enables it with `enabledMcpjsonServers`.
- **Empty defaults for projects.** The installer seeds `.mcp.json` and `.codex/config.toml` from `PROJECT_SEEDS` in `bin/vectora-kit.mjs`, which holds the empty files of ADR 0006, byte for byte. It no longer copies the repository's files, so projects still get no MCP servers.
- **Settings merge unchanged.** Only deny rules are merged into a project's `.claude/settings.json`, so `enabledMcpjsonServers` stays in this repository.
- **Tests.** One test asserts that a new project has no servers.
- **Token.** `GITHUB_PAT` is a fine-grained token in the maintainer's environment, never in a file. It needs access to the `vectora-os/kit` repository only: contents, pull requests and checks (read and write), issues (read and write). It is listed in `CONTRIBUTING.md`.

## Consequences

- **Agents get GitHub access.** Agents on this repository can open and update pull requests, read checks and comment through MCP. Everything an agent writes there goes through review: the branch rules (ADR 0010), and the autonomy rule that agents never merge.
- **Context cost.** Each Claude Code or Codex session in this repository loads the server's tool descriptions.
- **Synced and reviewed.** A change to the repository's MCP configuration is a change to `.mcp.json`. That path routes to `security-reviewer` and to the code owner.
- **Seeds can now diverge.** A seed file whose source has to differ from what projects receive must be listed in `PROJECT_SEEDS`; otherwise the repository's own configuration leaks into projects.
- **Reversal.** Empty both files and remove `enabledMcpjsonServers`; `PROJECT_SEEDS` can stay.
