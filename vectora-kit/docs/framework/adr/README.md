# Framework decisions (ADR)

Architecture decisions of Vectora Kit itself. They ship and update with the framework (`vectora-kit update`); a project records its own decisions in [docs/adr/](../../../../docs/adr/README.md). Rules and template are the same as for project ADRs ([template](../../../templates/adr.md)).

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-ai-organization-architecture.md) | AI organization as canonical sources plus generated runtimes | proposed |
| [0002](0002-activation-profiles.md) | Activation profiles and fallback agents | proposed |
| [0003](0003-councils-and-consensus.md) | Councils and multi-agent consensus for major decisions | proposed |
| [0004](0004-project-brain.md) | Project Brain as a search layer over canonical knowledge | proposed |
| [0005](0005-quality-gates-runner.md) | Quality gates from one configuration | proposed |
| [0006](0006-no-default-mcp-servers.md) | No MCP servers by default | proposed |
| [0007](0007-runtime-layer.md) | Runtime layer: deterministic orchestration, LLM execution in agent runtimes | proposed |
| [0008](0008-installer-and-project-config.md) | Installable framework: manifest, lock-based updates and project configuration | proposed |
| [0009](0009-minimal-agent-roster.md) | Minimal agent roster: one agent per zone of responsibility, team assembly by concerns | accepted |
| [0010](0010-repository-governance.md) | Repository governance of the framework source: branch rules, code owners, Renovate | accepted |
| [0011](0011-github-mcp-for-the-framework-repository.md) | GitHub MCP for the framework repository, not for projects | accepted |
| [0012](0012-release-on-explicit-instruction.md) | Release on the owner's explicit instruction | accepted |
| [0013](0013-contributions-under-mit-with-dco.md) | Contributions to the framework source under MIT with a DCO sign-off, no CLA | accepted |
| [0014](0014-vendor-skills-and-stack-mcp-servers.md) | Official framework skills and MCP servers by project stack | accepted |
| [0015](0015-vectora-kit-file-names.md) | Vectora Kit's own files are named after Vectora Kit | accepted |
| [0016](0016-framework-folders-in-vectora-kit.md) | In a project, the folders Vectora Kit owns live in `vectora-kit/` | accepted |
| [0017](0017-distribution-through-npm.md) | Vectora Kit is distributed as the `@vectora-os/kit` npm package | accepted |
| [0018](0018-npm-trusted-publishing.md) | npm releases are staged from GitHub Actions and approved by the owner | accepted |
