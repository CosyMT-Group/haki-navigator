# HAKI Directory Reporting Reference

## Required deliverables

Produce four readable reports when data is populated: an audit report, a population report, a completeness and remaining-gaps report, and a regression report. Produce a source-verification matrix and raw JSON artifacts alongside them.

## Audit report

Document the schema and routes inspected, seed conventions, live baseline, source standard, missingness, duplicates, invalid values, exact conflicts, pre/post counts, and unresolved holds. Separate observations from recommendations.

## Population report

List each inserted organization, slug, profile ID, verification state, source-backed fields, legal evidence, transaction status, skipped or excluded candidates, and any ignored payload fields. State whether existing records were changed.

## Completeness and gaps report

Report field-level coverage for names, slugs, counties, categories, phones, emails, websites, source notes, legal evidence, claims, ratings, reviews, and service offerings. Separate coverage gaps caused by missing records from gaps caused by schema limitations. Prioritize the next research batch by sector, county, public-service value, source readiness, and verification workload.

## Regression report

Record payload validation, source URL checks, SQL or migration safety checks, live row verification, duplicate groups, staging-ledger state, TypeScript, tests, build, and known environmental caveats. If a first attempt fails and rolls back, record the reason and correction.

## Evidence style

Use Markdown tables for comparable facts, full paragraphs for interpretation, and numeric reference-style citations for external facts. Include a References section with one link per cited source. State retrieval dates and distinguish official pages, legal sources, and third-party corroboration. Do not cite search snippets as final evidence.
