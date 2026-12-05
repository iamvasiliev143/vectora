---
name: supply-chain-security
description: Software supply chain — dependency pinning and lockfile integrity, provenance (SLSA), artifact signing and verification (Sigstore/cosign), SBOMs (CycloneDX/SPDX), CI hardening, typosquatting and malicious packages, third-party skills and MCP servers intake. Use for build integrity and third-party code risk (supply chain, SBOM, SLSA, provenance, signing, malicious package).
metadata:
  category: security
---

# Supply chain security

## Purpose

Ensure what we ship is what we built from what we trusted.

**Use when:** pipelines, releases, third-party intake.

**Not for:** application vulnerabilities in our code.

## Inputs

- Manifests, pipelines, artifacts, third-party candidates.

## Outputs

- SBOM, provenance and signing setup, intake assessments.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "supply chain security"` for prior decisions, patterns and anti-patterns.
- [Security standard](../../../vectora-kit/standards/security.md)

## Steps

1. **Pin.** Lockfiles, pinned CI actions by SHA, pinned base images.
   Done when no floating versions.
2. **Prove.** Build provenance and signatures for artifacts.
   Done when artifacts verifiable.
3. **Inventory.** SBOM per artifact; vulnerability matching.
   Done when SBOM attached to release.
4. **Intake.** Quarantine and review third-party code, skills, MCP servers.
   Done when intake record exists.

## Best practices

- Verify signatures at deploy time.
- Minimize install scripts (`--ignore-scripts` where possible).

## Common mistakes

- Trusting popularity as safety.
- Unpinned GitHub Actions.

## Example

Release: CycloneDX SBOM, cosign keyless signature, admission policy verifies signature before deploy.

## Reusable prompt

```text
Apply the Supply chain security skill (.agents/skills/supply-chain-security/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Assess pinning, provenance, signing and SBOM coverage, and review the third-party candidate.
Return: SBOM, provenance and signing setup, intake assessments..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
