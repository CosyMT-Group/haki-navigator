# Haki Navigator — Implementation Constitution
**Phase 26 | Architecture Freeze Enforcement**

*Note: This document governs engineering. For data population rules, see the **Knowledge Operations Manual (KOM)**. For production operations, see the **Platform Operations Manual (POM)**.*

> This document is the governing law for all future development on Haki Navigator. It introduces no new architecture. It certifies that all future work must operate within the boundaries established by Phases 1–25.

---

## Part I — Architecture Freeze Declaration

The Haki Navigator Core Architecture is **officially complete and frozen** as of Phase 25. The five architectural pillars are:

| Pillar | Phase | System |
|---|---|---|
| Knowledge Architecture | 11–22 | Canonical Knowledge Model (CKM) |
| Governance Architecture | 22 | Knowledge Governance Framework |
| Observability Architecture | 23 | Operational Intelligence (OPS) |
| Decision Architecture | 24 | Universal Decision & Rules Engine (UDRE) |
| Operational Architecture | 25 | Platform Control Plane (PCP) |

**No new architectural foundations may be introduced without a formal architecture review.** A formal review is required only when a proposed feature cannot be implemented using any combination of the five pillars above.

---

## Part II — The Zero Hardcoding Rule

No implementation may hardcode any of the following. Each item must be sourced from the corresponding system.

| Hardcoded Item | Required Source |
|---|---|
| Workflows and steps | `ckm_workflows`, `ckm_workflow_steps` |
| Services | `ckm_services` |
| Organisations | `ckm_organisations` |
| Contacts and phone numbers | `ckm_contacts` |
| Office locations | `ckm_locations` |
| Fees | `ckm_workflow_steps.fee*` fields |
| Laws and regulations | `ckm_laws` |
| Required documents | `ckm_workflow_steps.requiredDocuments` |
| Forms | `ckm_workflow_steps.forms` |
| Categories and navigation | `taxonomy_categories` |
| Eligibility rules | `udre_rules` and `udre_decisions` |
| Emergency numbers | `ckm_contacts` with `contactType = 'emergency'` |
| Feature availability | `pcp_feature_flags` |
| Platform configuration | `pcp_config` |
| Announcements | `pcp_announcements` |

A violation of this rule is a blocking defect. No pull request containing hardcoded civic knowledge may be merged.

---

## Part III — The Implementation Declaration

Every new feature implementation must include a declaration before development begins. The declaration must specify:

1. **CKM Entities Used** — Which canonical entity types does this feature read from or write to?
2. **Taxonomy Location** — Under which taxonomy slug does this feature live?
3. **UDRE Rules Used** — Which decision keys govern eligibility, routing, or action dispatch?
4. **Feature Flags** — Which `pcp_feature_flags` key controls this feature's availability?
5. **Permissions** — Is this a `publicProcedure`, `protectedProcedure`, or `adminProcedure`?
6. **Analytics** — Which `ops_analytics_snapshots` or `ops_signals` events does this feature emit?
7. **Operational Intelligence** — Does this feature contribute to `ops_citizen_experiences` or `ops_service_performance`?
8. **Offline Behaviour** — Is this feature available offline? If yes, which `ckm_offline_packs` category covers it?

If any item is omitted, the declaration must include an explicit justification for the omission.

---

## Part IV — Future Development Categories

All future work must belong to exactly one of the following four categories. No other category is permitted.

### Category 1: Knowledge Population
Inserting, updating, or verifying data in the CKM, taxonomy, or UDRE tables. This is pure data work. No application code changes are required or permitted.

**Examples:** Adding a new government organisation, populating workflow steps for ID replacement, adding a new county to the taxonomy, inserting emergency contact numbers.

### Category 2: Feature Implementation
Building a new user-facing capability that consumes existing architecture. The feature must pass the compliance audit before development begins.

**Examples:** A dedicated workflow detail page for land registration, a household document checklist, a court date reminder.

### Category 3: UX Refinement
Improving the visual design, interaction patterns, accessibility, or performance of existing pages without changing data models or business logic.

**Examples:** Improving the mobile layout of JourneyView, adding skeleton loaders, improving colour contrast ratios, adding keyboard navigation.

### Category 4: Production Hardening
Infrastructure, security, reliability, and operational improvements that do not change user-facing functionality.

**Examples:** Adding a CI/CD pipeline, configuring database backups, adding structured logging, writing E2E tests, security penetration testing.

---

## Part V — Pre-Implementation Compliance Audit

Before beginning any Category 2 (Feature Implementation) work, the following compliance audit must be completed and documented.

| Audit Question | Required Answer |
|---|---|
| Does this duplicate an existing CKM entity? | No |
| Does this bypass the CKM (hardcodes civic data)? | No |
| Does this bypass the Governance Framework? | No |
| Does this bypass the UDRE (hardcodes eligibility logic)? | No |
| Does this bypass the PCP (hardcodes feature availability)? | No |
| Does this introduce a new architectural layer? | No |
| Is this fully extensible to other jurisdictions? | Yes |

If all answers are correct, proceed directly to implementation. No additional architectural approval is required.

---

## Part VI — The Existing Architecture Reference

The following systems are available to every implementation. No implementation may claim that a capability is missing if it is listed here.

| Capability | System | Key Files |
|---|---|---|
| Taxonomy & Navigation | Phase 10 | `taxonomy_categories`, `TaxonomyNav.tsx` |
| Canonical Entity Rendering | Phase 12 | `EntityCard.tsx`, `WorkflowRenderer.tsx`, `OrganisationProfile.tsx` |
| Workflow Detail | Phase 13 | `WorkflowDetail.tsx` |
| Organisation Profile | Phase 13 | `OrganisationDetail.tsx` |
| Universal Search | Phase 18 | `UniversalSearch.tsx`, `ckm.search` |
| Knowledge Base | Phase 12 | `KnowledgeBase.tsx` |
| Emergency Engine | Phase 15 | `EmergencyEngine.tsx` |
| Location & Maps | Phase 16 | `LocationFinder.tsx` |
| Offline Packs | Phase 19 | `OfflinePacks.tsx`, `offline` router |
| Authentication | Phase 2 | `manus-oauth`, `protectedProcedure` |
| Authorisation | Phase 2 | `adminProcedure`, `protectedProcedure` |
| Knowledge Governance | Phase 22 | `AdminGovernance.tsx`, `governance` router |
| Operational Intelligence | Phase 23 | `AdminOps.tsx`, `OpsEntityPanel.tsx`, `ops` router |
| Decision Engine | Phase 24 | `JourneyOrchestrator.tsx`, `DecisionExplainer.tsx`, `udre` router |
| Feature Flags | Phase 25 | `pcp_feature_flags`, `pcp.evaluateFlag` |
| Remote Config | Phase 25 | `pcp_config`, `pcp.getRuntimeBundle` |
| Kill Switches | Phase 25 | `pcp_kill_switches`, `pcp.toggleKillSwitch` |
| Announcements | Phase 25 | `pcp_announcements`, `pcp.getActiveAnnouncements` |
| Experiments | Phase 25 | `pcp_experiments`, `pcp.recordExperimentEvent` |
| i18n Foundation | Phase 21 | `client/src/lib/i18n.ts` |
| Breadcrumb Navigation | Phase 21 | `CKMBreadcrumb.tsx` |
| Human UX Trail | Phase 9 | Unfinished task nudge, blocked state, "What's Next?" |
| Admin CKM | Phase 17 | `AdminCKM.tsx` |
| Admin UDRE | Phase 24 | `AdminUDRE.tsx` |
| Admin Control Plane | Phase 25 | `AdminControlPlane.tsx` |

---

## Part VII — Governance of This Document

This document is version-controlled in the repository at `references/IMPLEMENTATION-CONSTITUTION.md`. It may only be amended by a formal architecture review that documents:

1. The specific limitation of the current architecture that necessitates the amendment.
2. The proposed change and its impact on all five architectural pillars.
3. A compliance audit confirming the change does not break existing implementations.

**This document supersedes all previous architecture decisions where conflicts arise.**

---

## Part VIII — Definition of Done (Mandatory Exit Criteria)

Every feature, workflow, module, integration, knowledge package, and implementation within Haki Navigator must satisfy the following requirements before it is considered complete.

Completion is measured by quality, compliance, and operational readiness—not by code written.

### 1. Functional Completion

The implementation must:

* Work end-to-end.
* Contain no placeholder functionality.
* Contain no dead links.
* Contain no empty screens unless intentionally designed.
* Handle success, loading, offline, and error states.
* Support the complete citizen journey.

### 2. Architecture Compliance

Every implementation must:

* Reuse existing CKM entities.
* Reuse the Taxonomy hierarchy.
* Execute decisions through UDRE.
* Respect Platform Control Plane (PCP) feature flags where applicable.
* Reuse existing operational intelligence.
* Reuse existing governance workflows.
* Introduce no duplicate architecture.
* Introduce no parallel data models.
* Introduce no hardcoded civic knowledge.

### 3. Knowledge Compliance

Every fact displayed to a citizen must:

* originate from CKM,
* contain source attribution,
* respect governance lifecycle,
* support version history,
* remain auditable.

Official knowledge may never be embedded directly inside application code.

### 4. User Experience

Every implementation must be:

* mobile-first,
* Android-first,
* low-bandwidth friendly,
* accessible,
* readable,
* intuitive,
* resilient on unstable networks.

Offline behaviour must be explicitly defined as one of:

* Fully Offline
* Partially Offline
* Online Only

### 5. Operational Compliance

Where applicable every implementation must:

* emit analytics events,
* contribute operational intelligence,
* expose observability,
* support monitoring,
* generate audit records where appropriate.

### 6. Security Compliance

Every implementation must:

* validate all inputs,
* enforce authentication where required,
* enforce authorization,
* protect sensitive information,
* prevent privilege escalation,
* follow least-privilege principles.

### 7. Performance Compliance

Every implementation must:

* minimize network requests,
* minimize bandwidth usage,
* minimize memory consumption,
* support scalable pagination,
* maintain fast startup time.

No feature should significantly reduce application responsiveness.

### 8. Production Compliance

Before release every implementation must:

* pass automated tests,
* support feature flag rollout where appropriate,
* include rollback capability,
* update documentation where necessary,
* integrate with existing administration interfaces if required.

### 9. Universal Compliance Checklist

Every implementation must explicitly declare:

* CKM entities used
* Taxonomy location
* UDRE decision keys
* PCP feature flags
* Required permissions
* Analytics events
* Operational Intelligence integration
* Offline behaviour
* Search integration
* AI retrieval compatibility
* Map integration (where applicable)
* Notification support (where applicable)

No implementation may proceed until this declaration is complete.

---

## Part IX — Final Architecture Declaration

The Haki Navigator Core Architecture established in Phases 1–25 is officially frozen.

Phase 26 establishes the permanent implementation constitution governing all future engineering work.

From Phase 27 onward, phase numbers no longer represent architectural maturity.

They represent product delivery milestones built upon the frozen architecture.

All future work shall belong to one of four categories only:

1. Knowledge Population
2. Feature Implementation
3. UX Refinement
4. Production Hardening

No new foundational architecture shall be introduced unless a formal Architecture Review demonstrates that the existing pillars (CKM, Governance, OPS, UDRE, and PCP) cannot support the proposed capability.

Until such a review succeeds, every enhancement must be implemented by extending the existing architecture—not by replacing or duplicating it.

This declaration serves as the permanent engineering constitution for Haki Navigator.
