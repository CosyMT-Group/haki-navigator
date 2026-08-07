# HAKI Schema and Safety Reference

## Directory contract

The canonical live table is `public.business_profiles`. Always inspect the deployed columns before generating SQL. Common compatible fields include `name`, `tradingName`, `slug`, `category`, `area`, `county`, `town`, `country`, `organizationType`, `legalStatus`, `registrationStatus`, `acronym`, `industry`, `subcategory`, `websiteUrl`, `contactPhone`, `contactEmail`, `verificationStatus`, `officialWebsiteVerification`, `licenses`, `missionVision`, `claimStatus`, `rating`, and `reviewCount`.

The deployed profile table has constrained varchar fields. Validate string lengths before any live connection. In the current HAKI deployment, common limits include 255 for names, legal status, and official verification summaries; 128 for category, geography, and registration status; 64 for acronyms and phone values; 320 for email; and 512 for website URL. Do not assume these limits remain unchanged; query `information_schema.columns` before staging.

## Provenance rules

The current profile contract may not expose dedicated `relatedDocuments` or `relatedRegulations` columns. Preserve full source URLs in the research JSON, staging ledger, and report. Store only concise evidence summaries in constrained profile fields. If a future provenance migration is approved, add normalized source URL, source name, retrieval date, evidence type, and evidence hash fields without overwriting existing profile facts.

## Safety rules

Use additive insertion only. Use a stable batch identifier and idempotency checks. Never delete or overwrite existing profiles during population. Do not insert a candidate classified as duplicate, conflict, source hold, legal hold, or contact hold.

The live insertion script must default to dry-run. It may read `DIRECTORY_DATABASE_URL` only from the environment and must never print it. It must require an explicit live flag, use `sslmode=require`, open a transaction, and roll back on failure. A rollback migration must refuse deletion when claims, feedback, offerings, inquiries, moderation records, or other dependent activity exists.

Treat ratings, reviews, revenue, staff counts, performance measures, and other intelligence metrics as unavailable unless independently evidenced. Treat `NOT_PUBLIC` as an honest value for unavailable registration identifiers. Never use an email domain, phone number, or website host as a legal registration number.
