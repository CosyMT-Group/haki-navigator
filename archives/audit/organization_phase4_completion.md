# Phase 4 Organization Intelligence / Business Directory Completion

## Summary

The Phase 4 business-directory profile has been redesigned around the supplied reference layout: dark HAKI header, left organization navigation, central profile and product/location content, and a right-side trust and intelligence rail. The change is scoped to business profiles and does not remove the platform’s independent Human Journey routes or components.

## Completed changes

| Area | Change |
|---|---|
| Business profile layout | Preserved and refined the reference-driven three-column profile composition with hero identity, action buttons, trust rail, products, locations, notices, documents, Ask HAKI, reviews, analytics, and workspace. |
| Journey removal | Removed business-only Human Journeys navigation, journey referrals, journey/onboarding knowledge coverage, search wording that implied journeys belonged to a business profile, and the showcase business `humanJourneys` seed data. Global `/journey`, `/journeys`, and `/my-journeys` routes remain intact. |
| Contact data | Added persisted `contactVerification` JSON metadata to business profiles, with per-channel phone, email, WhatsApp, and official website values, status, source, last-verified date, and anti-scam notes. |
| Contact presentation | Added an Official Contact Reference panel with clickable phone, email, WhatsApp, and website channels. The panel distinguishes `Verified` from `Reference only` and links to the source record. |
| Anti-scam guidance | Added explicit guidance not to share OTPs, PINs, passwords, or payments through unlisted contacts. Safaricom’s seed profile now includes a source-linked customer-care reference for comparison. |
| URL handling | Normalized website URLs to avoid duplicate `https://` prefixes in hero actions, overview metadata, and contact links. |
| Migration | Added `drizzle/0029_business_contact_verification.sql` and updated runtime auto-migration safeguards. |

## Verification

| Check | Result |
|---|---|
| Type checking | Passed with `pnpm check`. |
| Phase 4 regression suite | Passed: 2 tests. |
| Journey scope scan | BusinessProfile and business seed contain no Human Journey / journey-referral fields; global journey routes remain present. |
| Contact metadata scan | Contact verification schema, migration, seed data, and UI panel are present. |
| Production build | Passed for Vite client and esbuild server bundle. |
| Diff validation | Passed with `git diff --check`. |

## Important data-governance note

The new contact panel deliberately distinguishes **Verified** from **Reference only**. Existing showcase and Safaricom seed contacts are source-linked directory references, not proof that HAKI independently verified the phone number or email. A production administrator must confirm each channel from the organization’s official domain, registry, or approved verification workflow before changing its status to `verified`.
