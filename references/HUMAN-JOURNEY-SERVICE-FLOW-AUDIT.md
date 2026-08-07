# Human Journey & Service Flow Audit

**Prepared:** 7 August 2026
**Scope:** Existing HAKI journey, CKM, taxonomy, emergency, notices, CIPE, organization, offline, and intelligence surfaces
**Database mutation:** None

## Current architecture

HAKI already has a substantial human-navigation foundation. The reachable route surface includes journey viewing, template preview, resume, workflow detail, orchestration, intake, emergency, offline packs, public participation, notices, knowledge, organization profiles, and a journey architecture matrix. The journey router supports templates, nodes, active journey state, resume codes, completion, blocked-step reporting, retry, archival, and county-office lookups. CKM provides organizations, locations, contacts, laws, workflows, workflow steps, services, life events, articles, and offline packs.

The existing `WorkflowRenderer`, `JourneyView`, `JourneyOrchestrator`, `GuidanceDisclosure`, `JourneyFrictionAlert`, `InstitutionCard`, `ProvenanceChip`, `Emergency`, `GuidedParticipationJourney`, and `NoticeInbox` are reusable rather than replaced. The existing journey seed data includes concrete flows such as crime reporting, lost-ID replacement, and sole-trader registration with documents, fees, offices, hours, phones, tips, and source metadata.

## Coverage report

| Coverage category | Findings |
|---|---|
| Content reused | Existing CKM workflows and steps; journey router state machine; JourneyView; WorkflowRenderer; institution and organization cards; provenance; emergency engine; CIPE guided participation; offline packs; notice and universal-search routes; journey architecture matrix. |
| Content enhanced | The reusable skill formalizes how the existing components should be combined into a complete human journey. The first UI enhancement will add a data-driven guidance-level and journey-readiness layer to existing journey rendering rather than create a parallel route. |
| Content newly created | Human Journey & Service Flow Architect skill; journey blueprint; accessibility and exception reference; coverage gates; audit report; a reusable Journey Readiness panel and its tests. |
| Content archived | None. Existing journeys and routes remain active. |
| Remaining gaps | Archetype context is not wired into UDRE execution; prerequisites are not surfaced; cost and timeline evidence remains partial; risk mitigation is missing; alternatives are not shown as explicit journey cards; document checklist/templates are partial; source verification is inconsistent; journey analytics is partial; inline maps and offline state sync remain partial. |

## First implementation slice

The first slice targets high-value gaps that can be improved without changing the database contract: visible guidance levels, a pre-flight readiness summary, consolidated requirements and risk signals, source/freshness disclosure, and explicit next actions. The new surface must remain data-driven, omit unavailable claims, link to existing journey actions, and preserve the existing resume, blocked, completion, and feedback flows.

## Non-goals for this slice

This gate does not invent live fees, legal conclusions, new eligibility rules, route-specific organization records, map providers, or a second state machine. It does not claim full completion of the national journey library. Those require source-backed CKM population and separate implementation gates.
