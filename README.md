<p align="center"><img src="docs/assets/vectora-logo.svg" alt="Vectora" width="320"></p>

# Vectora OS

Self-hosted, open-source workspace for developers and coding agents (Claude Code, Codex): issues, documents, ADRs and indexed project knowledge in one place, available to agents over MCP with citations and pinned revisions. Agents work in their own environment and report evidence; humans accept the result.

> Status: pre-alpha skeleton. Part of the [vectora-os](https://github.com/vectora-os) organization.

What Vectora is, its editions (Kit, Core, Cloud, Enterprise) and where the line between them is — [PRODUCT.md](PRODUCT.md); phases — [ROADMAP.md](ROADMAP.md).

## Run

```bash
cd deploy
docker compose up -d --build
curl http://localhost:8080/api/health
```

Two containers: `vectora` (API + MCP + worker + web) and `postgres` (PostgreSQL 19 + pgvector).

## Develop

Requirements: Node.js 26, pnpm 12.25+, Docker.

```bash
pnpm install
pnpm verify          # lint, test, typecheck, build
pnpm start:server    # http://localhost:8080/api
pnpm start:web       # http://localhost:4200
```

Repository layout, commands and rules for contributors and agents — [AGENTS.md](AGENTS.md).

## License

AGPL-3.0-only ([LICENSE](LICENSE)); `packages/contracts` — Apache-2.0.
