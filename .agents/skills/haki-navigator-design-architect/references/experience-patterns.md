# HAKI Experience Patterns

Use this reference when designing or reviewing HAKI product surfaces. Adapt patterns to repository evidence, audience, risk, and product requirements; do not treat them as fixed page templates.

## Start from the capability model

For each capability, define:

| Element | Question |
| --- | --- |
| Audience | Who is navigating, and what authority or context do they have? |
| Trigger | What brings them here now? |
| Job | What must they understand, decide, submit, find, or complete? |
| Object model | Which people, organizations, services, places, events, notices, journeys, records, or decisions are involved? |
| Primary path | What is the shortest responsible route to success? |
| Consequence | What happens after the action, and can it be reversed? |
| Trust | Which identity, source, mandate, status, freshness, verification, or privacy information is required? |
| States | What occurs during loading, no data, partial data, restricted access, error, success, and recovery? |
| Handoff | Where can the user continue, escalate, save, share, compare, or return? |
| Measure | Which observable outcome indicates that navigation improved? |

## Use a coherent page anatomy

Compose surfaces from recognizable regions when relevant:

1. **Global orientation:** identity, primary navigation, search or Ask HAKI access, role or account context, language, and critical alerts.
2. **Local orientation:** breadcrumb, title, status, scope, ownership, last updated, and local navigation.
3. **Decision summary:** the most important meaning, next action, risk, or status.
4. **Primary workspace:** content, task, analysis, comparison, form, or interaction.
5. **Supporting context:** evidence, relationships, history, guidance, definitions, and related services.
6. **Continuation:** save, share, subscribe, follow, escalate, provide feedback, or move to the next journey step.

Preserve hierarchy without forcing every page to contain every region.

## Homepage and landing experience

Design the homepage as an orientation and capability-discovery surface, not a collage of product promotions.

| Need | Pattern |
| --- | --- |
| Understand HAKI | State the human-navigation proposition in direct language and connect it to concrete tasks |
| Start quickly | Provide prominent search or Ask HAKI access plus high-frequency pathways |
| Discover capability | Group Organization Intelligence, notices, human journeys, emergency services, civic participation, and business intelligence by user intent |
| Establish trust | Show institutional context, coverage, sources, verification, freshness, privacy, and service status where appropriate |
| Continue a journey | Surface recent, saved, relevant, or role-based activity only when identity and consent support it |

Use a strong hero only when it accelerates understanding or action. Avoid oversized decorative areas that push essential services below the initial viewport. Design anonymous, authenticated, role-based, degraded-service, and emergency states.

## Search and Ask HAKI

Treat conventional search and conversational guidance as related but distinct modes. Let users understand which mode they are using and how results were produced.

### Search architecture

Include, as appropriate:

- Query entry with clear scope and correction behavior.
- Result grouping by entity or intent, such as organization, service, notice, journey, participation, business, or emergency.
- Facets that reflect user decisions rather than internal database fields.
- Result items with type, source, status, freshness, relationship, and next action.
- No-result recovery with corrected terms, broader scope, related entities, and direct help.
- Saved search, compare, follow, share, or export only when supported by the audience and privacy model.

### Ask HAKI architecture

Define:

1. What the system can and cannot answer.
2. Whether the answer is generated, retrieved, official, advisory, or mixed.
3. Sources, freshness, confidence or uncertainty, and applicable jurisdiction.
4. Follow-up pathways and links to authoritative records or services.
5. Safety handling for emergencies, regulated decisions, personal data, and unsupported requests.
6. Conversation persistence, deletion, sharing, and account behavior.
7. Loading, partial-answer, source-conflict, refusal, timeout, and recovery states.

Do not use human-like confidence styling to hide uncertainty. Make critical next actions explicit and prevent generated language from appearing to be an official determination when it is not.

## Organization Intelligence

Model organizations as connected entities, not static profile pages.

A useful information architecture may include:

| Section | Purpose |
| --- | --- |
| Identity | Official name, type, verification, mandate, jurisdiction, contacts, and status |
| Structure | Parent, child, peer, oversight, partner, and related entities |
| Leadership and responsibility | Roles, accountability, and service ownership with appropriate privacy controls |
| Services and capabilities | What the organization does and how a person can act |
| Evidence and activity | Notices, publications, participation, performance, projects, updates, and history |
| Intelligence | Trends, comparisons, dependencies, risks, and actionable insights with source and method |
| Navigation | Related journeys, services, locations, organizations, and escalation routes |

Design verified, unverified, incomplete, changed, merged, inactive, disputed, and access-restricted states. Prevent visual hierarchy from implying endorsement, legal authority, or performance conclusions unsupported by evidence.

## CIPE, public participation, and polling

Make participation legitimate, understandable, inclusive, and traceable.

Cover the complete lifecycle:

1. **Discover:** purpose, sponsoring body, scope, eligibility, location, timeline, and relevance.
2. **Understand:** background, proposals, evidence, alternatives, consequences, and accessible materials.
3. **Decide to participate:** method, identity requirements, privacy, moderation, public visibility, and time commitment.
4. **Contribute:** structured or open input, save and resume, attachments, validation, accessibility, and language support.
5. **Review and consent:** submission summary, declarations, editability, and consequence.
6. **Confirm:** receipt, reference, next steps, deadlines, and withdrawal or correction path.
7. **Track:** status, moderation, publication, responses, synthesis, and decision timeline.
8. **Close the loop:** outcome, rationale, impact of participation, dissent or minority views, and follow-up action.

For polls, distinguish scientific polling, consultation, preference signals, binding votes, and informal engagement. Do not use the visual authority of one category for another. Explain sampling, eligibility, methodology, duplicate handling, result status, and limitations when relevant.

Design anonymous, authenticated, ineligible, duplicate, moderated, saved-draft, submitted, edited, withdrawn, closed, extended, and results-pending states.

## Dashboards and analytics

Begin with the decisions each role must make. Avoid copying one dashboard across citizens, organizations, businesses, government, and administrators.

| Audience | Typical emphasis |
| --- | --- |
| Citizen | Personal relevance, service status, obligations, opportunities, saved journeys, alerts, and next actions |
| Organization | Mandate, services, relationships, demand, performance, participation, notices, and operational risks |
| Business | Market and organization context, opportunities, requirements, interactions, risk, and action tracking |
| Government | Coverage, outcomes, service delivery, public needs, coordination, geography, trends, and exceptions |
| Administrator | System health, content quality, permissions, moderation, data freshness, adoption, and operational exceptions |

Structure analytics around:

- Decision summary and current status.
- KPI meaning, unit, time period, target or comparator, source, freshness, and quality.
- Filters with visible active scope, reset, persistence, and URL or share behavior when appropriate.
- Trends, comparisons, composition, geography, distribution, and exceptions selected according to the question.
- Drill-down paths that preserve context and offer return navigation.
- Annotation, methodology, export, alert, or action only when useful.

Design first-use, no-data, insufficient-data, partial-data, stale-data, restricted-data, delayed-data, anomalous-data, loading, error, and export states. On narrow screens, prioritize decisions and alerts; move dense comparisons into purposeful detail views rather than miniaturizing charts.

## Emergency navigation

Prioritize immediate comprehension, safe action, location or jurisdiction relevance, and resilience.

Surface:

1. What is happening and how severe or verified it is.
2. Who is affected and which location or time window applies.
3. The immediate action in direct language.
4. Official source, update time, and next expected update.
5. Call, message, map, route, shelter, reporting, or assistance actions appropriate to the event.
6. Accessible alternatives, low-bandwidth behavior, language options, and offline or cached guidance where supported.
7. Resolution, all-clear, expiry, and correction states.

Do not bury urgent action beneath branding or analytics. Avoid ambiguous colors and alarmist motion. Distinguish official alerts, community reports, unverified information, preparedness guidance, and historical events.

## Human journeys and knowledge

Represent a journey as a navigable sequence with prerequisites, choices, evidence, actors, progress, and recovery—not merely a long article.

Include:

| Element | Purpose |
| --- | --- |
| Goal and eligibility | Clarify who the journey is for and the intended outcome |
| Overview | Show steps, duration, cost, dependencies, and responsible organizations |
| Current position | Keep the user oriented without implying completion unsupported by data |
| Step guidance | Explain action, documents, channels, deadlines, alternatives, and help |
| Evidence | Link authoritative sources, definitions, and related knowledge |
| Progress | Distinguish self-reported, system-verified, submitted, approved, and blocked states |
| Recovery | Explain how to correct, retry, escalate, switch channel, or resume |
| Continuation | Suggest the next relevant journey, service, organization, or saved action |

For knowledge pages, establish provenance, authorship or responsible organization, review date, jurisdiction, related entities, and a clear route from learning to action.

## Notifications and notices

Distinguish a **notice** published for an audience from a **notification** delivered to a specific user or context.

Define category, source, reason received, urgency, timestamp, status, expiry, required action, destination, read or handled behavior, and preference controls. Group by user task or consequence rather than merely by date. Prevent low-value volume from obscuring emergencies, deadlines, access changes, or required actions.

Design unread, read, handled, expired, retracted, corrected, muted, delivery-failed, and no-notification states. Preserve an audit trail when consequence requires it.

## Profiles, identity, and settings

Separate public profile, verified identity, account access, organization role, preferences, privacy, security, notifications, connected services, and data management. Explain which changes are immediate, reviewed, public, reversible, or organization-controlled.

Use confirmation and re-authentication proportionate to consequence. Provide clear save, cancel, undo, recovery, session, and access-revocation behavior. Never imply that a local profile field changes an official record unless the workflow actually does so.

## Enterprise and administration portals

Optimize for repeat work, high information density, permissions, auditability, and exceptions without sacrificing clarity. Provide role-aware navigation, filters, bulk action safeguards, selection summaries, dry-run or preview where useful, and explicit consequences.

For consequential bulk or administrative actions, require a review step, affected-item count, excluded-item explanation, permission check, partial-failure behavior, and recovery or rollback path where technically possible.

## Responsive and cross-platform behavior

For each major region, document one of these behaviors:

| Behavior | Meaning |
| --- | --- |
| Persist | Remains visible because it is essential |
| Reflow | Changes arrangement while retaining content and priority |
| Collapse | Becomes a summary with an explicit way to expand |
| Relocate | Moves to another region while remaining discoverable |
| Prioritize | Shows the highest-value subset first |
| Transform | Uses a different interaction suited to the platform |
| Defer | Moves nonessential content to a detail surface |

Preserve user position, active filters, unsaved input, selection, and context during responsive changes when technically feasible. Account for touch, pointer, keyboard, screen reader, zoom, orientation, safe areas, virtual keyboards, and platform navigation conventions.

## Define every flow with a state matrix

Use this template for primary journeys:

| Step | User goal | Entry conditions | Interface and action | System response | Failure or alternate path | Accessibility and responsive notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `[goal]` | `[role/data/context]` | `[surface/action]` | `[feedback/state]` | `[recovery]` | `[requirements]` |

At minimum, test a successful path, a first-time path, a missing-data path, a permission boundary, a recoverable error, an unrecoverable error with support, long content, narrow viewport, keyboard-only interaction, and reduced-motion behavior when applicable.
