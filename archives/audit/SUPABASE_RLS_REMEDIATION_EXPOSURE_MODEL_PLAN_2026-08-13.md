# Supabase RLS Remediation Exposure-Model Plan

**Plan date:** 2026-08-13  
**Scope:** A read-only remediation-planning recommendation based on the completed RLS review.  
**Implementation status:** **Not approved and not started.** No RLS policy, grant, function, view, database object, migration, seed, application code, secret, runtime setting, or deployment setting was changed.

## Recommendation

Haki Navigator should adopt a **server-mediated Data API model** as its target architecture. The browser already reaches application data through authenticated tRPC calls, while the server uses a trusted direct PostgreSQL connection. The managed platform nevertheless records current PostgREST activity and identifies 120 public tables as externally reachable with RLS disabled. The correct direction is therefore to treat direct Data API table access as **deny by default**, preserve the server-mediated application surface, and expose a dedicated, narrow API schema only if a future product requirement demonstrates that browser-side Supabase access is necessary. [1] [2]

This recommendation does **not** mean that merely turning off the Data API is a sufficient long-term fix. Data API disablement is a possible containment control. The durable fix is a reviewed combination of least-privilege grants, RLS on any exposed tables/views, restricted RPC execution, safe defaults for future objects, and an explicit identity model. Supabase documents that grants decide whether a role can reach an object and RLS decides which rows it can reach; both must be designed and deployed together. [1]

> **Decision required before implementation:** Approve either the recommended server-mediated model, a hybrid dedicated-API-schema model, or a direct authenticated Data API model. Do **not** begin with policy SQL until the model and identity semantics are selected.

## Current exposure and role baseline

The completed review established that 120 public tables are reported as RLS-disabled and exposed to `anon` and `authenticated`. Catalog evidence adds 122 public tables without RLS/policies, default privileges that perpetuate broad grants, public execution on 1,078 functions, and direct execution of project-owned `SECURITY DEFINER` trigger helpers. The difference between 120 and 122 is attributable to extension/system-support objects included in the catalog inventory; both counts must be refreshed immediately before an implementation. [2]

| Role or path | Current effective state | Target under recommended model | Implementation dependency |
|---|---|---|---|
| `anon` | Full major table grants and public function execution across the reviewed surface. | No direct table access. Permit only explicitly reviewed read-only projections if a future API schema is approved. | Revoke broad grants; enable RLS for exposed objects; catalog regression test. |
| `authenticated` | Same broad table and function grants as `anon`. | No direct table access while Manus OAuth/tRPC remains the user-facing path. | Same as `anon`; no `auth.uid()` policy until an identity bridge is approved. |
| `service_role` | Bypasses RLS and has administrative reach. | Server-only; never expose through browser code or client configuration. | Secret/credential handling review in a later approved scope. |
| Trusted server connection | The app uses a direct PostgreSQL pool after Manus OAuth/tRPC authorization. | Continue only as the server-mediated path, subject to application guard regression tests. | Verify database owner/bypass behavior in staging before force-RLS decisions. |
| `postgres` / object owner | Owns public helper functions and is used by the trusted database connection path. | Retain only trusted operational access; do not make it a client role. | Verify whether any future `FORCE ROW LEVEL SECURITY` would alter server behavior. |
| `supabase_admin` | Platform-managed administrative and extension ownership. | Not an application principal. | Do not repurpose or grant application access. |

## Affected-table access matrix

This is the planning-level object manifest. It does not authorize SQL against any table. The complete current classification basis is preserved in `audit/RLS_REMEDIATION_PLANNING_NOTES_2026-08-13.md` and must be regenerated before implementation.

| Data class | Affected tables | Anonymous direct API | Authenticated direct API | Recommended policy/grant direction |
|---|---|---|---|---|
| System, test, and extension support | `search_schema`, `test_table`, `security_architecture`, `dummy_invariant_constraints`, `spatial_ref_sys` | Deny. | Deny. | Remove application-role grants; handle extension ownership separately; do not add app-specific policies until ownership is understood. |
| Public-reference candidates | `aggregate_publications`, `business_profiles`, `business_service_offerings`, `ckm_administrative_areas`, `ckm_contacts`, `ckm_jurisdictions`, `ckm_knowledge_articles`, `ckm_laws`, `ckm_life_events`, `ckm_locations`, `ckm_offline_packs`, `ckm_organisations`, `ckm_services`, `ckm_workflow_steps`, `ckm_workflows`, `consultation_questions`, `consultations`, `emergency_contacts`, `institution_county_offices`, `institutions`, `journey_nodes`, `journey_templates`, `notice_sources`, `notice_tags`, `notices`, `opportunities`, `partner_locations`, `partner_services`, `resource_categories`, `resource_tags`, `resources`, `service_catalogue`, `service_metric_definitions`, `service_partners`, `taxonomy_categories`, `human_intents`, `human_intent_mappings`, `user_archetypes`, `user_archetype_journey_mappings`, `official_documents`, `service_quality_scores`, `national_relationship_graph`, `pcp_announcements`, `ckm_entity_performance_rankings` | Deny initially. | Deny initially. | Permit read only for a separately approved published/verified projection; never grant direct mutation to `anon`. |
| User-owned, citizen, or relationship records | `accessibility_reports`, `action_completions`, `active_journeys`, `business_claims`, `business_feedback`, `business_responses`, `ckm_appeals`, `ckm_cases`, `ckm_complaints`, `ckm_notifications`, `conversation_messages`, `correction_requests`, `delegations`, `feedback`, `household_members`, `inclusion_profiles`, `notice_reads`, `notice_saves`, `offline_response_records`, `participation_responses`, `partner_reviews`, `platform_feedback`, `response_answers`, `response_receipts`, `support_tickets`, `task_evidence`, `taxonomy_user_pins`, `taxonomy_user_recents`, `ticket_messages`, `users`, `workspace_members`, `platform_notifications` | Deny. | Deny under the recommended model. | Keep server-mediated. A future direct API needs a verified immutable subject claim, an owner-key map, and explicit delegated-access rules. |
| Administrative, moderation, staging, audit, and control plane | `business_moderation_events`, `ckm_analytics_records`, `ckm_verification_records`, `consultation_audit_events`, `founder_workspaces`, `inclusive_content_variants`, `institution_responses`, `metric_observations`, `moderation_reports`, `notice_review_events`, `notice_versions`, `roadmap_stages`, `roadmap_tasks`, `stage_gates`, `verification_requests`, `workspace_audit_events`, `knowledge_governance_logs`, `pcp_feature_flags`, `pcp_kill_switches`, `pcp_flag_history`, `pcp_config`, `pcp_experiments`, `pcp_experiment_variants`, `pcp_experiment_events`, `pcp_config_history`, `business_profile_staging_batches`, `business_profile_staging_records` | Deny. | Deny. | Server-only. If an administrator API is required later, expose a narrow audited RPC—not a table grant—and separately validate role claims. |
| Operational intelligence and analytics | `ops_citizen_experiences`, `ops_entity_status`, `ops_status_history`, `ops_signals`, `ops_service_performance`, `ops_change_intelligence`, `ops_recommendations`, `ops_analytics_snapshots`, `ops_ai_model_performance`, `ops_quality_scores`, `ops_ai_learning_events` | Deny. | Deny. | Server-only. Public content must be deliberately projected to a read-only publication object with disclosure review. |

## Exposure-model options

| Option | Description | Benefits | Constraints and risks | Recommendation |
|---|---|---|---|---|
| **A. Server-mediated only** | Disable direct Data API access after consumer validation; retain Manus OAuth → tRPC → trusted server → PostgreSQL. | Matches the current browser architecture; removes direct table/RPC reachability as a product surface; avoids immediate OAuth-to-Supabase identity mapping. | A runtime/API setting change; may affect unknown PostgREST consumers, and it does not replace least-privilege cleanup for future re-enablement. | **Preferred immediate model**, subject to a separately approved consumer-impact validation. |
| **B. Hybrid dedicated API schema** | Keep internal tables server-only and expose only deliberately designed read-only projections or RPCs from a dedicated API schema. | Clear surface boundary; supports limited future public mobile/client use without exposing the operational `public` schema. | Requires schema/API configuration, migration design, published-state projections, grants, RLS/views/RPC review, and client/API contracts. | **Preferred long-term extension** if a direct client API is later justified. |
| **C. Direct authenticated Data API** | Allow clients to read/write selected tables directly under RLS. | Reduces server round trips for narrowly suitable features. | Requires a secure Manus OAuth-to-Supabase JWT/claim identity bridge, owner/delegation model, code/configuration changes, and exhaustive abuse testing. | **Not recommended now.** Consider only under a separate identity-integration approval. |
| **D. Retain public schema as direct API** | Add per-table RLS policies and continue using direct access on the existing `public` schema. | Least architectural movement in the short term. | Largest blast radius; 120 affected tables; current grants/default ACLs are unsafe; difficult to distinguish internal helpers and operational controls from public products. | **Do not select.** |

The recommendation is **Option A now, with Option B as the only permitted future direct-access extension**. Option A must be paired with a later least-privilege hardening migration; otherwise the same grants remain a latent exposure if the Data API is ever re-enabled. Option B must use a dedicated exposure manifest rather than granting direct access to the current operational tables. [1]

## Required RLS, grant, and API controls

The planned control model is intentionally fail-closed. It contains no executable SQL because implementation is not approved.

| Object category | Required direct-access control | RLS requirement | Grant requirement | API surface implication |
|---|---|---|---|---|
| Internal `public` tables | Direct API denied. | Enable RLS as defense in depth once staged behavior is validated. | Remove `anon`/`authenticated` table privileges; preserve only required trusted-server capability. | No REST, GraphQL, or direct client-table contract. |
| Approved public projections | Read-only only. | Use RLS if the projection is exposed; review view security semantics. | `SELECT` only for approved role(s); no DML grants. | Explicit `/rest`/GraphQL projection contract, versioned and documented. |
| User-owned objects under any future direct API | Owner, member, and delegated relationships only. | Separate `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policy semantics, each grounded in immutable claims. | Minimum operation-specific grants. | No client call until identity bridge, cross-user denial tests, and relationship-expiry tests pass. |
| Operator/admin work | No table exposure. | RLS may protect storage but must not be treated as the admin API. | No direct `anon`/`authenticated` grants. | Use server-side tRPC or a narrowly reviewed administrator RPC with audit logging. |
| Trigger/internal helpers | No direct RPC reachability. | RLS does not govern function execution. | Revoke `EXECUTE` from `anon`, `authenticated`, and `PUBLIC`; restrict to owner/trigger path. | Move helper functions out of exposed schemas where feasible; pin `search_path`; review `SECURITY DEFINER` individually. |
| Future objects | No accidental exposure. | Enable RLS in the same approved migration when exposed. | Default privileges must be deny-by-default. | CI/governance check rejects unclassified exposed object creation. |

## Migration and deployment dependencies

The remediation cannot safely be represented as a single blanket `ALTER TABLE ... ENABLE RLS` event. Each future stage needs an owner, a classified object list, a grant/policy manifest, explicit validation, and a rollback point.

| Dependency | Why it is blocking | Required evidence before the related implementation stage |
|---|---|---|
| Data API consumer inventory | Recent managed logs contain PostgREST activity. Disabling or reconfiguring it without consumer validation can interrupt unknown integrations. | Aggregate log/consumer review, named owner confirmation, and a rollback decision. |
| Migration governance blocker | The repository retains a duplicate historical migration and mixed migration metadata. An untracked security migration risks worsening history drift. | Separate approval for the migration-governance repair or a documented authoritative managed migration path. |
| Manus OAuth identity semantics | Current application identity is server-mediated, not proven to be a Supabase `auth.uid()` identity. | Written claim/subject mapping, role model, deletion/revocation behavior, and abuse tests. |
| Runtime auto-migrate/seed behavior | The server invokes migration/seed code after a successful database connection. | Separate approval to make production database initialization deterministic and attributable before policy rollout. |
| Object ownership and function inventory | `SECURITY DEFINER` execution and force-RLS can affect server behavior. | Fresh catalog export covering table owners, function ACLs, trigger dependencies, views, and extensions. |
| Staging parity | A policy may deny legitimate use even where server-side tests pass. | Disposable/staging Supabase environment and representative non-sensitive test data. |

## Approval-gated deployment sequence

| Gate | Proposed activity | Change category | Go/no-go evidence | Rollback boundary |
|---|---|---|---|---|
| 0. Baseline capture | Refresh catalog, grants, policies, defaults, function ACLs, advisor findings, and API log summary. | Read-only. | Signed object manifest and confirmed 120/122 reconciliation. | No state change. |
| 1. Exposure decision | Confirm Option A, B, or C and record known external consumers. | Architectural approval. | Owner approval, consumer list, service interruption plan. | No state change. |
| 2. Containment pilot | If Option A is approved, disable Data API in a staging-equivalent environment first; validate application server, Storage, Realtime, and integrations separately. | Runtime/API configuration. | No unexpected production-path dependency; explicit owner sign-off. | Re-enable only in the pilot if necessary. |
| 3. Governance and runtime preparation | Resolve the approved migration path and production initialization behavior. | Migration/runtime work. | New checkpoint, approved migration contract, deterministic deploy plan. | Restore pre-stage checkpoint/setting; no blanket re-grant. |
| 4. Internal-object hardening | Apply a forward-only, class-bounded migration to revoke broad grants, enable RLS, harden default ACLs, and revoke trigger-helper RPC execution. | Managed database migration. | Catalog assertions, tRPC regression suite, and server continuity verification. | Revert only the affected object group using the recorded pre-change manifest. |
| 5. Optional API-schema pilot | Implement one published read-only projection group if Option B is separately approved. | Schema/API/migration/code as needed. | Anonymous read-only tests, mutation denial, view/RPC tests, documentation. | Remove projection grant/API exposure without changing internal tables. |
| 6. Progressive completion | Repeat by class only after prior gate stability. | Managed database/application as needed. | Security advisor delta, access-control tests, monitoring window. | Per-group rollback; never globally restore legacy DML grants. |

## Validation plan

| Area | Required test | Passing condition |
|---|---|---|
| Grants and policies | Catalog regression query for every object in the approved manifest. | No unclassified `anon`/`authenticated` DML grant; RLS/policy state matches the manifest. |
| Data API containment | REST and GraphQL/RPC checks in staging for protected objects. | Anonymous/authenticated calls are denied unless an object is explicitly approved as public read-only. |
| User isolation | Same-user, other-user, delegated, expired delegation, removed member, and administrator scenarios. | No cross-user or stale-delegation row access. |
| Public reference access | Published, unpublished, verified, superseded, and malformed state scenarios. | Only the approved fields and published states are visible; all mutation fails. |
| Function safety | Trigger writes, direct RPC attempts, `SECURITY DEFINER` ACLs, and fixed `search_path` checks. | Trigger dependencies keep working; direct helper calls are denied. |
| Application continuity | Existing tRPC authorization tests plus representative public, user, and admin journeys against the managed connection. | Legitimate application flows work; backend access failures are observable and fail closed. |
| Platform assurance | Supabase security advisor and log review after each stage. | No RLS-disabled exposed table or unreviewed direct helper execution; denial telemetry remains within expected limits. |

## Monitoring and rollback

Post-implementation monitoring must track the Supabase security advisor, PostgREST authorization failures, unexpected RPC names, grant/default-privilege drift, policy coverage, `SECURITY DEFINER` function settings, server database errors, and tRPC `UNAUTHORIZED`/`FORBIDDEN` rates. Owners must review the first deployment window rather than relying on a silent automated rollout.

Rollback must be **per approved object group**. Before each stage, capture the exact grants, policies, default ACLs, function settings, view settings, and API configuration. If a policy or grant causes an outage, the first response is to identify whether the server-mediated path can continue or whether the intentionally exposed API surface can be temporarily disabled. Do not restore the historic blanket `anon`/`authenticated` DML model. A future rollback migration must be separately reviewed and tested in staging before any managed-project execution.

## Explicit non-actions and next decision

This phase does not apply the platform’s suggested RLS SQL, disable the Data API, alter a role, issue a grant or revoke, create a policy, change a function/view, alter migration metadata, edit runtime code, or modify any secret or configuration. The four older unchecked tracker items remain outside this scope.

The next authorized action, if any, should be one of the following: approve the **Option A containment and migration-governance preparation plan**, approve an **Option B dedicated API-schema design**, or request additional read-only confirmation of Data API consumers. Direct RLS implementation requires a new explicit approval after this recommendation is reviewed.

## References

[1]: [Supabase — Securing your API](https://supabase.com/docs/guides/api/securing-your-api)

[2]: [Supabase — Securing your data](https://supabase.com/docs/guides/database/secure-data)

[3]: `audit/SUPABASE_RLS_SECURITY_REVIEW_2026-08-12.md` — completed read-only RLS security review.

[4]: `audit/RLS_REMEDIATION_PLANNING_NOTES_2026-08-13.md` — current affected-table classification and runtime planning evidence.
