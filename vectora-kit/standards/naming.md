# Standard: Naming

## Scope

Names of files, directories, code identifiers, agents, skills, branches and resources.

## Rules

1. Agents, skills, metrics, workflows, playbooks and checklists use kebab-case ids equal to their file or folder name.
2. Code identifiers follow the language convention (camelCase/PascalCase in TypeScript, snake_case in Python); names come from the glossary.
3. Booleans read as questions (`isActive`, `hasAccess`); functions as verbs; types and classes as nouns.
4. No abbreviations except those in the glossary; no type suffixes in names (`userList` → `users`).
5. Branches: `<type>/<short-topic>` where type is a Conventional Commit type (`feat/team-invitations`).
6. Cloud resources: `<project>-<env>-<component>`; every resource tagged with owner and cost center.

## Checks

- [ ] New terms are in the glossary.
- [ ] Ids are kebab-case and match files.
- [ ] No deprecated synonyms from the glossary.
