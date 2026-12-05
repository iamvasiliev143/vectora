# Standard: Versioning

## Scope

Versions of packages, applications, APIs and events.

## Rules

1. Packages and applications use Semantic Versioning 2.0.0: MAJOR for breaking, MINOR for features, PATCH for fixes; `0.x` means unstable.
2. HTTP APIs: major version in the path (`/v1`); additive changes do not bump it.
3. Events and protos: backward-compatible evolution; breaking changes create a new event version or package.
4. Deprecation: announce with date, `Deprecation`/`Sunset` headers for HTTP, a migration guide, and a minimum notice period approved by the owner.
5. The version is tagged on the exact commit whose artifacts are released.

Reference: https://semver.org/

## Checks

- [ ] Version bump matches change type.
- [ ] Deprecations have dates and guides.
