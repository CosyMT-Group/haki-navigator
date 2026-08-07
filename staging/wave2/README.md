# HAKI Wave 2 Verified Core Staging Package

**Batch:** `haki-wave2-2026-08-07`
**Records:** 7 fully verified organizations
**Database population during preparation:** None

## Included records

The package includes Athi Water Works Development Agency, Kenya National Highways Authority, Tourism Regulatory Authority, Kenya Wildlife Service, Kenya Utalii College, Rural Electrification and Renewable Energy Corporation, and Communications Authority of Kenya.

The following Wave 2 candidates are intentionally excluded because they are not fully verified: KenGen and KETRACO require legal-instrument follow-up; National Housing Corporation requires a recoverable official contact page; Kenya Tourism Board remains on an email hold; and Konza Technopolis Development Authority requires legal-instrument follow-up.

## Files

`0020_wave2_verified_core_staging.sql` creates or updates the shared batch and record staging ledger and inserts the seven source-verified payloads into the ledger. It does **not** insert into `public.business_profiles`.

`0020_wave2_verified_core_inserts.sql` contains the explicit SQL statements for `public.business_profiles`. It requires the staging batch to contain exactly seven ready records and blocks when a candidate slug or normalized name already exists. It is not automatically executed and must be reviewed and authorized separately.

`0020_wave2_verified_core_rollback.sql` is a guarded rollback. It refuses to delete any profile that has claims, service offerings, feedback, inquiries, responses, moderation events, or other dependent activity.

`wave2_verified_ready_payload.json` is the normalized source-backed payload used to generate the SQL. It records source URLs, confidence, evidence, and caveats separately from constrained profile summary fields.

## Safe order of operations

First review the payload and source matrix. Then apply the staging migration in a controlled migration process. Run read-only reconciliation against the current live directory. Only after a separate explicit authorization should an operator execute the insertion SQL in a transaction. After commit, verify the batch ledger, inserted IDs, total profile count, normalized-name duplicates, source-note coverage, verification state, claims, ratings, and reviews.

No file in this package was executed against Supabase during generation. No Wave 2 record has been inserted.

## Provenance and schema notes

The current business-profile schema has constrained summary fields and may not expose dedicated related-document columns. The package preserves full source URLs in the normalized payload and staging ledger. `officialWebsiteVerification` is deliberately concise, and ratings/reviews remain zero because source verification is not evidence of user experience metrics.
