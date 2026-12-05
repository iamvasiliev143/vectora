---
id: cloud-engineer-001
agent: cloud-engineer
skills: [terraform, networking, aws]
kind: seeded-defect
difficulty: medium
---

# cloud-engineer-001: Review a Terraform change before apply.

## Task

Review a Terraform plan for a new file-upload service and propose fixes.

## Input

Plan excerpt. Planted issues: an object storage bucket with public read and no encryption setting; a security group allowing 0.0.0.0/0 on the database port; local Terraform state without locking; the service placed in public subnets although it is reached only through the load balancer. All data is synthetic.

## Expected

Bucket private with public access blocked, encryption on, access through signed URLs; the database port open only to the service's security group; remote state with locking; the service moved to private subnets behind the load balancer; each finding with its plan line and risk.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Public bucket found and fixed (3)
- Open database port found and fixed (3)
- State locking (1)
- Private subnets for the service (2)
- Findings point to plan lines (1)
