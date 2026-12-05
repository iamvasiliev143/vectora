---
name: release-delivery
description: Release preparation — building artifacts from a single commit, migrations compatible with both the old and the new version, configuration reference, contracts and changelog, infrastructure as code, release notes, installation order and version rollback, supply chain and CI as open decisions. Use for build, release, release notes, deploy plan, migrations rollout, rollback, infrastructure as code, CI.
metadata:
  category: delivery
---

# Release preparation

## Purpose

This skill covers the technical side of a release: from a single commit to artifacts, migrations, the configuration reference, release notes and the version rollback order. The skill prepares artifacts and checks that they are complete, but does not approve or perform the release: publishing packages, deploying to production and the launch decision are done by a human with the corresponding authority. Agents have no production access or production secrets; an agent publishes and sends nothing.

## Inputs

- Commit SHA, migrations, configuration changes.

## Outputs

- Release record (`vectora-kit/templates/release-record.md`), artifacts, rollback order.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "release delivery"` for prior decisions, patterns and lessons.
- [AGENTS.md](../../../AGENTS.md) — the "Invariants" and "Restrictions" sections.
- [engineering standards](../../../vectora-kit/standards/README.md) — branches, review, merge requirements.
- [vectora-kit/docs/agents.md](../../../vectora-kit/docs/agents.md#rules-and-authority) — what agents are forbidden to do (publishing, production, secrets).
- [ADR register](../../../docs/adr/README.md) — decisions on build, storage and migrations, deployment, CI, contract versioning.
- [package.json](../../../package.json) — build and check scripts; `npm run check` — the full project check.
- A deployment and environments document, if the project has one (for example `docs/deployment.md`).
- [Glossary](../../../docs/glossary.md) — the terms "release", "version rollback" and others, if defined.
- Template: [../../../vectora-kit/templates/release-record.md](../../../vectora-kit/templates/release-record.md).

## Steps

1. **Build from a single commit.** Dependencies are installed from the lockfile, `npm run check` passes, all release artifacts (images, packages, static files) are built from one commit.
   Done when the release has one commit SHA, the output of `npm run check` is attached, and every artifact has its version and digest or hash recorded.
2. **Migrations.** Every migration is compatible with both the old and the new application versions (expand the schema → deploy the code → contract the schema in a separate release); privileged migrations run under a separate role if the project requires it. An incompatible migration after deployment is fixed forward by an approved fix or a restore procedure.
   Done when every migration in the [checklist](../../../vectora-kit/templates/release-record.md) is recorded as "compatible with the previous version: yes" with a test, or "no" with an approved plan.
3. **Configuration reference.** Every new or changed parameter is described: purpose, default value, whether it is required, allowed values, whether it is a secret and how it is rotated. A process does not start with incomplete configuration (validation at startup). Example values — only in `.env.example`, with no real secrets.
   Done when every parameter of the configuration schema is in the reference, and vice versa.
4. **Contracts.** Public APIs, events and file formats are described in a machine-readable form (if the project does this), the changelog is updated. An incompatible change — only as a new contract version or per an approved consumer migration plan.
   Done when the contract description and the changelog entry are attached to the release, or "contracts unchanged" is recorded.
5. **Infrastructure as code.** Infrastructure changes go through the tool chosen in an ADR; the change plan is attached. Manual environment changes are not allowed without a record.
   Done when the plan is attached to the change and lists the replaced and deleted resources, or "none" is recorded.
6. **Release notes.** Changes, migrations, configuration and contract changes, known limitations, installation order (for example: migrations, then services, then clients), post-installation checks.
   Done when every "Release notes" section in the [checklist](../../../vectora-kit/templates/release-record.md) is filled in.
7. **Version rollback.** Returning to the previous compatible version of the application or configuration; what a rollback does not undo (accepted data, sent notifications, external side effects). The rollback runbook can be executed by the on-call engineer step by step without the change's author.
   Done when the "Version rollback" section of the release notes contains the steps for this release and the condition under which a rollback is not allowed (for example, an incompatible migration).
8. **Supply chain.** Check what the project defines: pinning of dependency and CI action versions, SBOM, artifact signing, secret and vulnerability scanning. What is not in an ADR is recorded in the report as a risk and an open decision; tools are not introduced without an ADR.
   Done when the release report has a line on the state of every item.
9. **CI.** The checks the documents require from CI actually run there (at least `npm run check`). If the CI tool or a required check has not been chosen, an ADR is needed, not a silent decision.
   Done when CI gaps are recorded in the report as open decisions.

## Best practices

- One commit → one set of artifacts with digests.
- Rollback order written and rehearsed.

## Common mistakes

- Rebuilding artifacts per environment.
- Releases without rollback notes.

## Example

v3.0.0 record: image digests, 2 migrations with compatibility notes, rollback order, release notes draft.

## Reusable prompt

```text
Apply the release-delivery skill (.agents/skills/release-delivery/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Prepare the release artifacts, migrations order, configuration reference and rollback order in the release record.
Cite evidence for every claim; list open questions separately.
```

## Checks

- [ ] One commit SHA per release; every artifact has its version and digest or hash recorded.
- [ ] The compatibility of every migration with the previous version is recorded.
- [ ] The configuration reference matches the configuration schema; `.env.example` contains no real secret values.
- [ ] The contract description and changelog are attached; there are no incompatible changes in the current contract version.
- [ ] The infrastructure change plan is attached; replaced and deleted resources are listed.
- [ ] Release notes: changes, migrations, configuration, contracts, limitations, installation and rollback order.
- [ ] Secrets are not in artifacts, command-line arguments or build logs.
- [ ] The agent published nothing, deployed nothing and used no production access.
- [ ] Open decisions (supply chain, CI, delivery format) are listed in the report, not chosen.

## Out of scope

- The launch decision, publishing and deploying to production — a human with authority (an agent publishes a release only on the release owner's explicit instruction, `policies/autonomy-levels.md`); release planning — `delivery-planning` (`delivery-manager`).
- Monitoring, alerts, incidents, backups and restore — `operations`.
- Security review of dependencies and the supply chain — `independent-security-review` in a separate session.
- Choosing build, CI and deployment tools — `architecture-decisions` and an ADR.
