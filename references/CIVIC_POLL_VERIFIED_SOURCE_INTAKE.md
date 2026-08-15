# Civic Poll Verified-Source Intake Contract

## Purpose

This contract governs the creation of any future row in `civic_polls`. The managed schema is available, but **no poll record may be created from an illustrative seed, mock, inferred fact, or unsourced summary**.

## Required source evidence

Each proposed civic-poll record must be supported by a source package containing the issuing authority, the original public URL, retrieval date, publisher verification evidence, exact question/options, closing date, jurisdiction, and the content steward responsible for review. The source URL must resolve to an official issuing-authority publication or a verifiable statutory/public-participation notice.

| Canonical field | Required evidence | Intake rule |
|---|---|---|
| `organizationName`, `organizationType`, `isIssuerVerified`, `logoUrl` | Authority page or official notice. | Use the authority’s published identity; do not infer affiliation or verification. |
| `title`, `whyItMatters`, `essentialBackground`, `question` | Official poll/consultation source. | Quote or accurately summarize only the source material; preserve provenance in the intake record. |
| `optionsJson`, `scenariosJson`, `budgetCategoriesJson`, `influenceReasonsJson` | Official published response instrument. | Record only publisher-defined choices; no generated options or weighted scenarios. |
| `closingDate`, `timezone`, `status`, `jurisdiction`, `county` | Official deadline and scope. | Do not calculate or estimate dates; leave unavailable fields null where the source is silent. |
| `relatedConsultationSlug`, `relatedJourneySlug`, `relatedLawUrl` | Existing canonical record or official source URL. | Link only after the target is verified. |
| `sourceUrl`, `verificationStatus`, `isDemo` | Source package and internal verification review. | Public records require `isDemo = false`; prototypes remain outside production data. |

## Publication workflow

1. Capture the source package and retrieval timestamp.
2. Validate required fields and publisher authority.
3. Insert or update the canonical `civic_polls` row with `verificationStatus = 'pending_review'` or equivalent non-published state.
4. Verify the content and set the publishable status only through the authorized data-governance workflow.
5. Create a published `civic_poll_aggregates` record only from persisted responses and documented methodology; suppress aggregates below the configured threshold.
6. Verify that the UI reflects the canonical row and provenance after reload.

## Prohibitions

The following are prohibited: copying `SEED_POLLS` into managed data; presenting illustrative response totals or regional percentages as real; generating a poll from an AI answer; publishing a record without an official source URL; and returning a hardcoded poll when no canonical row exists.

Until a source-verified record is present, public poll interfaces must show a truthful no-published-polls state.
