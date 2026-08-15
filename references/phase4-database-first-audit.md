# Phase 4 Database-First Compliance Audit

**Scope:** Canonical organization profile route (`/directory/:slug`), KCB Bank Kenya, Safaricom PLC, and Muthokinju Paints and Cement.  
**Mode:** Read-only code and contract audit. No remediation implementation is authorized by this report.

## Canonical source map

| Visible data group | Canonical source | Backend/API path | Canonical profile UI path | Status |
|---|---|---|---|---|
| Organization identity, logo, colors, description, category, contacts, channels, products, requirements | `business_profiles` | `businesses.getBusinessProfile` | `BusinessProfile.tsx` | **Compliant for persisted records** |
| Organization-specific offerings | `business_service_offerings` | `businesses.getBusinessProfile` | `offerings` → profile services | **Compliant when rows exist** |
| Source-verified announcements | `business_announcements` | `businesses.getBusinessProfile` | `profile.announcements` / communication panel | **Compliant after current runtime table deployment** |
| Feedback | `business_feedback` | `businesses.getBusinessProfile` | `reviews` | **Truthful empty state pending managed legacy schema alignment** |
| Inquiries | `business_inquiries` | `businesses.getBusinessProfile` | profile interaction state | **Truthful empty state pending managed legacy schema alignment** |

## Findings requiring approval-gated remediation

| Severity | Evidence | Database-first risk | Required remediation direction |
|---|---|---|---|
| High | `server/routers/businesses.ts` imports and falls back to `SAMPLE_BUSINESSES` for directory search and unresolved profile records | Production data can be silently substituted with seeded memory content | Remove production fallback; return typed unavailable/not-found states when canonical queries fail or return no record |
| High | `client/src/components/AdaptiveProductsServicesCatalogue.tsx`, `OrganizationLocationsNetwork.tsx`, and `OrganizationDocumentsRepository.tsx` contain organization-specific default catalogues, locations, documents, fees, and contacts | Active Phase 4 sub-tabs can render hardcoded real-world organization data instead of canonical records | Replace default arrays with `business_profiles` extensions / dedicated normalized tables and truthful empty states |
| High | `BusinessProfile.tsx` supplies an unconditional KCB-specific HAKI sample video when profile media is absent | The organization communication card presents non-database media as profile content | Store media metadata and provenance in the canonical organization communications model; show unavailable state when none exists |
| Medium | `BusinessProfile.tsx` defines KCB-specific question presets and generic profile question recommendations | Organization-specific prompts can become a second source of knowledge | Source questions from `business_profiles.faqs` or a dedicated verified question table; render an empty state otherwise |
| Medium | `buildContactVerification()` contains a Safaricom-specific contact object; `notifications.ts` includes slug-to-color defaults and an index-zero sample fallback | Official contacts and organization presentation state bypass persisted records | Move verification channels and color records to profile fields or organization metadata; reject index-zero fallback |
| Medium | `server/seeds/businesses.ts` contains production-like organization records, including legacy Muthokonjo data and third-party image URLs | Seed information can conflict with live canonical records if fallback activates | Limit seed content to isolated test/dev fixtures and prevent runtime use in production routes |

## Static UI retained legitimately

The page title structure, tab labels, generic action labels, icons, layout geometry, accessibility labels, loading skeleton, and generic unavailable/error messages are presentation behavior rather than HAKI information. They may remain static.

## Required remediation acceptance tests

1. Update a persisted organization logo, product, communication, contact, or color; reload the profile; and confirm the UI changes without a frontend code change.
2. Remove a record; confirm that the UI displays a truthful empty/unavailable state rather than an organization-specific fallback.
3. Verify that KCB, Safaricom, and Muthokinju never display each other’s products, contacts, media, requirements, documents, or locations.
4. Verify all organization counts and badges are calculated from persisted query results.

## Decision gate

The new frozen rule is adopted. The listed runtime fallback and hardcoded-content findings must be remediated through a separately approved, schema-first implementation package before Phase 4 can be certified fully database-first.
