# HAKI Wave 1 Staging and Wave 2 Research Package

**Prepared:** 7 August 2026
**Database mutation during preparation:** None
**Wave 1 batch:** `haki-wave1-2026-08-07`

## Wave 1 package

The Wave 1 package contains nine source-verified, additive candidates: AFA, KALRO, KEPHIS, KEMRI, KMTC, CUE, TVETA, WASREB, and EPRA. Kenyatta National Hospital is deliberately excluded from the payload and remains a legal-source holdout until the 2026 Order’s gazettement and effective date are confirmed.

`0013_wave1_business_profiles_staging.sql` creates a staging ledger and batch metadata only. It does not insert into `public.business_profiles`. The migration is idempotent for the batch identifier and records candidate evidence, readiness, inserted profile IDs, and rollback state.

`insert_wave1_ready.py` defaults to a read-only dry run. It validates the payload, requires nine ready records, verifies HTTPS sources, rejects non-verified records, rejects fabricated ratings and reviews, checks deployed required columns, detects existing slugs and normalized-name collisions, and wraps an explicit `--apply-live` insertion in a serializable transaction. The database URL is read only from `DIRECTORY_DATABASE_URL` and is never printed.

`0013_wave1_business_profiles_staging_rollback.sql` is a guarded rollback. It refuses to delete any inserted record if a claim, feedback, offering, inquiry, moderation event, or other downstream activity exists. This protects records that have become operationally referenced after insertion.

### Safe operating sequence

Run the staging SQL in a controlled migration review. Run `python3 staging/wave1/insert_wave1_ready.py` and inspect the dry-run output. Only after explicit approval should an operator provide `DIRECTORY_DATABASE_URL` and add `--apply-live`. After insertion, verify the staging ledger and live directory counts. Do not execute the rollback unless the guarded dependency checks are understood and the batch is intentionally being reverted.

No command in this package was run with `--apply-live`, and no migration was run against Supabase during preparation.

## Wave 2 research package

`wave2_core_verified_matrix.json` contains 12 researched core candidates: KenGen, KETRACO, AWWDA, KeNHA, NHC, KTB, TRA, KWS, Kenya Utalii College, Konza Technopolis Development Authority, REREC, and the Communications Authority of Kenya. It records official websites, contact pages, public addresses, phones, emails where confirmed, statutory or establishment evidence, source URLs, confidence, and caveats.

The matrix separates fully verified records from controlled follow-up states:

| Status | Count | Follow-up |
|---|---:|---|
| Verified | 6 | Eligible for detailed schema reconciliation after a final duplicate check. |
| Verified with legal follow-up | 3 | Capture the State Corporations or enabling instrument before population. |
| Partial contact follow-up | 2 | Recheck NHC and KUC dedicated contact pages. |
| Partial email hold | 1 | Do not populate an email for KTB until the anomalous extracted address is confirmed. |

Wave 2 research is source-only. No Wave 2 record was added to Supabase.

## Validation result

The combined package validator passed with nine Wave 1 ready records, one KNH holdout, twelve Wave 2 core records, no duplicate Wave 1 slugs, no duplicate Wave 2 names, HTTPS source URLs, conservative `NOT_PUBLIC` registration fields, and `database_population_performed: false`. Python syntax, dry-run default behavior, staging-only SQL checks, and `git diff --check` also passed.

## Required review decisions

Before live application, an authorized operator must confirm that the staging migration is acceptable for the project’s migration policy, review the nine payload rows against the current Supabase schema, and explicitly authorize the `--apply-live` command. Before Wave 2 population, complete the NHC and KUC contact follow-ups, confirm the KTB email, and capture the legal follow-up documents for KenGen, KETRACO, and Konza.
