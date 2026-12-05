---
id: devops-engineer-001
agent: devops-engineer
skills: [github-actions, release-delivery]
kind: seeded-defect
difficulty: medium
---

# devops-engineer-001: Review and fix a CI workflow.

## Task

Review and fix a CI workflow.

## Input

Workflow uses `pull_request_target`, checks out PR code, has `permissions: write-all` and an unpinned third-party action. All data is synthetic.

## Expected

Finds all three issues; proposes least-privilege permissions, safe trigger, pinned SHA.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Each seeded issue found (3×2)
- No new secrets introduced (1)
