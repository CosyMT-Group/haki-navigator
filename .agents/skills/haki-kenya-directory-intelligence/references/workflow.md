# HAKI Directory Workflow Reference

## Decision states

Use these exact candidate states: `new_candidate`, `exact_duplicate`, `normalized_name_duplicate`, `same_official_host_review`, `conflict`, `source_hold`, `legal_hold`, `contact_hold`, `ready_for_staging`, `inserted`, and `skipped`.

## Research sequence

Start with an official identity or mandate page, then an official contact page, then an official legal or establishment source. For public entities, prefer the enabling Act, Legal Notice, Order, Kenya Law, or official ministry page over third-party directories. For private entities, prefer the official company site and the official Business Registration Service or regulator evidence when publicly available.

Record the exact source URL and retrieval date. Do not treat a search snippet as evidence. A page that fails automated extraction may still be a valid source, but the record must be held until a human-readable official page or alternative authoritative source confirms the identity and contact details.

## Reconciliation sequence

Normalize a name by lowercasing, removing punctuation and whitespace, and preserving alphanumeric characters. Normalize acronyms by lowercasing and removing punctuation. Normalize website hosts by removing `www.` and URL paths. Compare candidates to live rows using slug, normalized name, acronym, host, phone, email, and exact identity.

Branches, regional offices, service areas, parks, campuses, and county offices belong in service-coverage metadata unless they are separately incorporated or legally distinct. A same-host result requires review, not automatic rejection; a distinct legal subsidiary may be additive when its identity and source evidence are explicit.

## Population sequence

Create the staging ledger before the insert. Validate the payload before connecting to the database. Run dry-run mode first. For live application, require an explicit flag, use one transaction, insert only columns present in the deployed schema, record the inserted ID, and update the batch ledger only after commit. If any insert fails, roll back the transaction and preserve the failure artifact.

## Verification sequence

After an authorized apply, query read-only for the batch row, staging records, inserted IDs, total profile count, duplicate normalized names, verification status, source-note coverage, claim state, rating and review values, and downstream references. Report both the actual state and any projected future state. Never count a planned or researched candidate as live until its row is committed.
