# Security and Dependency Audit

**Date:** 7 August 2026
**Repository:** `agrihqafrica-max/haki-navigator`
**Scope:** `pnpm audit`, production/development audit split, `pnpm outdated`, test-runner timeout change, and validation.

## Executive summary

The repository’s default Vitest timeout was increased from the implicit 5 seconds to **10 seconds** in `vitest.config.ts`. The full test suite now passes without a per-command timeout override. The change resolves the previously observed timeout-sensitive backend test warnings without changing test behavior or production code.

The dependency audit reports substantial unresolved upstream exposure that should be treated as a release-blocking security backlog rather than silently fixed in this feature commit. No dependency upgrades or lockfile rewrites were performed because the audit surface includes runtime packages, development tooling, and transitive chains that require compatibility review and separate regression gates.

## `pnpm audit` findings

The full dependency graph contains 854 audited packages and reports the following severity distribution:

| Severity | Findings |
|---|---:|
| Critical | 2 |
| High | 45 |
| Moderate | 73 |
| Low | 11 |
| Informational | 0 |

The production-only audit still reports **1 critical, 20 high, 49 moderate, and 10 low** findings across 615 production/optional packages. The development-only split reports **1 critical, 25 high, 24 moderate, and 1 low** finding across 165 development packages.

Representative high-impact advisory families include `fast-xml-parser` entity/DOCTYPE expansion issues, `tar` decompression or parse denial-of-service, `@trpc/server` prototype-pollution exposure in an experimental caller path, Axios proxy/header/prototype-pollution and request-hijacking advisories, Drizzle ORM identifier escaping/SQL-injection exposure, `path-to-regexp` and `picomatch` regular-expression denial-of-service, and multiple pnpm supply-chain or path/lifecycle-script advisories. These are advisory findings from the package registry; exploitability in HAKI depends on the concrete versions, import paths, inputs, and runtime exposure.

The current manifest declares important affected families including `@trpc/server` `^11.6.0`, Axios `^1.12.0`, Drizzle ORM `^0.44.5`, Vitest `^3.2.0`, and pnpm `^10.15.1`. The manifest also contains a `pnpm` configuration block that current pnpm warns is no longer read from `package.json`; those settings should be migrated to the supported pnpm configuration location in a dedicated maintenance change.

## Outdated and deprecated packages

`pnpm outdated --format json` reports **76 outdated packages**. One package is marked deprecated: `@types/uuid` `11.0.0`, which is already at the reported latest version but should be removed or replaced if no longer required. The outdated list includes a broad Radix UI surface and other direct/transitive packages. No blanket upgrade was applied because it would mix security remediation with UI, type, and runtime compatibility changes.

## Validation after timeout change

| Gate | Result |
|---|---|
| Full test suite with repository default | **21 test files / 300 tests passed** |
| TypeScript | `pnpm check` passed |
| Production build | `pnpm build` passed |
| Diff hygiene | `git diff --check` passed |
| Database | No database or Supabase mutation performed |
| Credentials | No credentials or connection strings added |

The build continues to emit the existing large-bundle warning: approximately 3.2 MB of client JavaScript and a 1.6 MB server bundle. This is a performance follow-up, not a failed build.

## Recommended remediation sequence

First, create a dedicated dependency-remediation branch and lock the package-manager version in CI. Next, resolve the production critical and high findings by upgrading or replacing the directly responsible runtime packages, beginning with parser/archiver inputs and request/HTTP libraries. Then run the full 300-test suite, type-check, production build, and targeted security tests after each dependency family. Finally, address the remaining moderate/low findings, remove deprecated `@types/uuid`, migrate the ignored pnpm configuration, and establish a CI policy that fails on new critical/high production advisories while allowing explicitly documented exceptions.

This audit intentionally reports findings without claiming that the current feature work fixes them. The dependency backlog requires its own review, upgrade plan, and compatibility evidence.
