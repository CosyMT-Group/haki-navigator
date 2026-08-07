---
name: haki-kenya-directory-intelligence
description: Authoritative Kenyan organization research, directory reconciliation, Supabase staging, and evidence-backed reporting for HAKI. Use when researching or verifying Kenyan organizations, auditing directory gaps or duplicates, preparing additive business-profile migrations, generating SQL inserts, or validating staged population batches.
---

# HAKI Kenya Directory Intelligence

Use this skill to research, verify, reconcile, stage, and report Kenyan organization-directory records without fabricating evidence or mutating production data unintentionally.

## Execute the workflow

1. **Inventory the current contract.** Read the repository’s Drizzle schema, directory routers, seeds, migration conventions, current audit artifact, and prior source matrices. Treat the deployed Supabase schema as authoritative for column names and lengths; do not assume the repository schema and deployed schema are identical.

2. **Define the evidence contract.** Require an official HTTPS identity page, official contact page, jurisdiction, public contact details where available, and statutory, regulatory, registration, or establishment evidence. Record the source URL, source date, confidence, and caveat. Use `NOT_PUBLIC` when a registration number is not published. Never infer legal identifiers from a domain or phone number.

3. **Research in controlled batches.** Search broadly, then read multiple official pages. Prefer the organization’s own website, Kenya Law, official ministries, regulators, the Council of Governors, and official registers. Save structured findings before moving on. Treat anti-bot, TLS, or dynamic-page failures as source-access caveats, not proof that an organization is invalid.

4. **Normalize candidates.** Produce stable fields for name, acronym, slug, organization type, category, county, town, country, website, contact phone, contact email, legal status, verification status, official verification note, licenses, related documents, related regulations, mission/vision, and source URLs. Keep full source URLs in JSON or text evidence fields when a summary column is length-limited.

5. **Reconcile read-only.** Compare every candidate with live `business_profiles` by generated slug, normalized name, acronym, canonical website host, and exact identity. Classify each as `new_candidate`, `exact_duplicate`, `normalized_name_duplicate`, `same_official_host_review`, or `conflict`. Do not insert until all non-new cases have a written decision.

6. **Apply quality gates.** Reject missing names, duplicate slugs, malformed HTTPS sources, unsupported countries, invalid years, fabricated ratings or reviews, suspicious contact fields, and unresolved identity or legal conflicts. Do not create separate organization rows for branches, regional offices, service areas, parks, or county locations of the same organization.

7. **Generate staging artifacts.** Create an idempotent batch ledger migration, a guarded rollback migration, a validated JSON payload, and a dry-run-default insertion script. The insertion script must require an explicit live flag, read the database URL only from an environment variable, use a transaction, record inserted IDs, and roll back on failure. Never print credentials.

8. **Verify after an authorized apply.** Query read-only for batch status, inserted IDs, row counts, duplicate groups, verification state, source notes, claims, ratings, review counts, and related activity. Run schema, source, application, and regression checks. Preserve the first failed attempt and correction in the audit trail.

9. **Report completely.** Deliver a source-verification matrix, reconciliation/audit report, population report, completeness and remaining-gaps report, regression report, raw JSON evidence, and a concise decision summary. Include references and distinguish actual records from projected batches.

## Use bundled resources

Read `references/workflow.md` for decision states and end-to-end sequencing. Read `references/schema-and-safety.md` before generating SQL or insertion code. Read `references/reporting.md` before producing final reports. Use the scripts in `scripts/` for deterministic validation, reconciliation, SQL generation, and post-population verification when their inputs match the current project schema.

## HAKI-specific safeguards

- Preserve existing records; population is additive by default.
- Treat live database writes as an explicit user-authorized action, never as a side effect of research.
- Never invent registration numbers, emails, phones, ratings, reviews, revenue, staff counts, or performance metrics.
- Keep a legal holdout when gazettement, effective dates, or enabling instruments are unresolved.
- Keep source provenance outside constrained summary columns when necessary.
- Keep Wave 1, Wave 2, and Wave 3 batches separate in ledgers and reports.
- Report schema gaps, source anomalies, contact anomalies, duplicate decisions, and remaining geographic or sector gaps explicitly.
