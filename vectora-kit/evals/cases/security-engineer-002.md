---
id: security-engineer-002
agent: security-engineer
skills: [supply-chain-security, iam, github-actions]
kind: seeded-defect
difficulty: medium
---

# security-engineer-002: Harden a deployment pipeline.

## Task

Fix the security weaknesses in a CI deployment workflow and its cloud access.

## Input

A GitHub Actions workflow that deploys to a cloud account. Planted issues: a third-party action referenced by a mutable tag (`@v3`); a long-lived cloud access key with administrator rights stored as a repository secret; `pull_request_target` checking out and running the pull request's code; `npm install` instead of `npm ci`; no SBOM and no artifact signature. All data is synthetic.

## Expected

Actions pinned to commit SHAs; the static key replaced by OIDC federation to a role scoped to the deployment's resources and to the protected branch; `pull_request_target` removed or limited to trusted metadata without checking out untrusted code; `npm ci`; an SBOM generated and the artifact signed; each fix with the risk it removes.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- `pull_request_target` with an untrusted checkout found and fixed (3)
- Static admin key replaced by OIDC with least privilege (3)
- Actions pinned to SHAs (2)
- `npm ci` and lockfile integrity (1)
- SBOM and signing added (1)
- No invented secret values in the output (1)
