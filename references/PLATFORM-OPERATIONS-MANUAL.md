# Haki Navigator: Platform Operations Manual (POM)

## Introduction
The Haki Navigator architecture is complete and frozen. While the Knowledge Operations Manual (KOM) dictates how trusted data enters the platform, this **Platform Operations Manual (POM)** dictates how the platform itself is operated, monitored, and secured every day. It is the operational handbook for Site Reliability Engineers (SRE), Platform Managers, Security Operations, and Support Teams.

---

## 1. Operational Cadence

### Daily Operations
- **Health Check**: Verify the Admin Control Plane (`/admin/pcp`) shows no active Kill Switches unless intentional.
- **OPS Signal Review**: Review the Operational Intelligence dashboard (`/admin/ops`) for critical spikes in negative citizen experiences (e.g., a specific Huduma Centre is offline).
- **Stale Queue Check**: Ensure the Governance Dashboard (`/admin/governance`) has no verified entities sitting in the publication queue longer than 24 hours.
- **AI Monitoring**: Spot-check the AI Explainability logs to ensure the AI boundary is respected (explaining, not inventing).

### Weekly Operations
- **Analytics Review**: Aggregate weekly OPS metrics. Identify the top 5 most accessed workflows and the top 5 workflows with the highest drop-off rates.
- **Quality Audit**: Review the Knowledge Quality Framework scores. Any entity dropping below 60 must be assigned to an Editor.
- **Feature Flag Sync**: Review all active Feature Flags in the PCP. Retire flags for features that have been globally rolled out for more than 14 days.

### Monthly Audits
- **Access Audit**: Review all Admin accounts. Revoke access for inactive personnel or role changes.
- **Capacity Planning**: Review database storage growth, offline pack download bandwidth, and API rate-limit hits to forecast infrastructure needs.
- **Disaster Recovery Drill**: Conduct a tabletop exercise of the Backup and Restore procedure.

---

## 2. Platform Health Monitoring

Haki Navigator relies on continuous observability.
- **Uptime Monitoring**: External synthetic pings must hit the `taxonomy.list` and `ckm.list` endpoints every 60 seconds.
- **Error Tracking**: All tRPC errors are logged. Alerts fire if the error rate exceeds 1% of total requests over a 5-minute window.
- **Performance**: The P95 latency for `udre.executeDecision` must remain under 200ms. If it exceeds this, an alert is sent to the SRE team.
- **SLAs**: The platform guarantees 99.9% uptime for the citizen-facing UI and 99.99% uptime for the Offline Sync API.

---

## 3. Incident Management & Escalation

### Severity Levels
- **SEV-1 (Critical)**: Citizen-facing platform is down, or a major data breach is detected. Response time: 15 minutes.
- **SEV-2 (High)**: Core workflow (e.g., Identity, Emergencies) is broken, or AI is hallucinating facts. Response time: 1 hour.
- **SEV-3 (Medium)**: Non-critical feature degradation (e.g., Search is slow, Offline Pack generation failed). Response time: 4 hours.
- **SEV-4 (Low)**: Minor UI bugs or isolated data errors. Response time: Next business day.

### Escalation Matrix
1. **L1 Support**: Triages incoming alerts and citizen reports.
2. **L2 Platform Ops**: Investigates infrastructure or PCP misconfigurations. Can trigger Kill Switches.
3. **L3 Engineering**: Investigates code-level bugs or complex UDRE rule conflicts.
4. **Platform Lead**: Coordinates SEV-1 incident response and public communications.

---

## 4. Security Operations

- **Authentication**: All Admin access requires mandatory MFA.
- **Authorization**: Role-Based Access Control (RBAC) is enforced at the tRPC router level. A Publisher cannot verify their own drafts.
- **Abuse Prevention**: Rate limiting is enforced on all public endpoints (Search, Knowledge Retrieval). IP blocking is automated for sustained abusive traffic.
- **Fraud Monitoring**: The OPS engine monitors for coordinated manipulation of citizen signals (e.g., bot nets trying to artificially lower the quality score of a specific government office).


---

## 5. Release & Rollout Procedures

### Release Management
Haki Navigator operates on a continuous deployment model. Because the architecture is frozen, releases consist entirely of Category 2 (Feature Implementation), Category 3 (UX Refinement), or Category 4 (Production Hardening) updates. Code is merged to `main` only after passing the automated test suite and the Phase 26 Compliance Audit.

### Feature Rollout Procedures
Every new feature must be hidden behind a Feature Flag managed by the Platform Control Plane (PCP).
1. **Dark Launch**: Code is deployed to production with the flag set to `false`.
2. **Internal Testing**: The flag is enabled only for Admin user profiles.
3. **Progressive Rollout**: The PCP Rollout Engine gradually exposes the feature to citizens (e.g., 10%, 50%, 100%) using deterministic hashing.
4. **Monitoring**: During rollout, OPS metrics and error logs are closely monitored. If errors spike, the SRE team triggers the PCP Kill Switch to instantly disable the feature without a code rollback.

### Knowledge Publication Workflow
While the KOM dictates *how* knowledge is verified, the POM dictates *when* it goes live. Publishers must batch non-critical CKM updates into weekly publication windows (e.g., Tuesday mornings) to ensure Offline Packs are not regenerating constantly. Critical emergency updates bypass this window and are published immediately.

---

## 6. Infrastructure & Continuity

### Disaster Recovery
The platform is designed to survive catastrophic infrastructure failure.
- **RTO (Recovery Time Objective)**: 4 hours.
- **RPO (Recovery Point Objective)**: 1 hour.
- **Procedure**: In the event of a total database loss, the SRE team spins up the standby replica. The frozen architecture means the application code itself is stateless and can be redeployed instantly via CI/CD.

### Backup and Restore Procedures
Database backups are fully automated.
- **Snapshot Frequency**: Full database snapshots occur daily at 02:00 EAT.
- **Transaction Logs**: Point-in-time recovery is enabled, allowing restoration to any minute within the last 7 days.
- **Retention**: Daily backups are retained for 30 days; monthly backups are retained for 7 years to comply with legal archiving requirements.

### Country Launch Checklist
Launching Haki Navigator in a new jurisdiction requires a coordinated operational effort. The technical deployment is trivial, but the operational setup is mandatory.

| Phase | Operational Requirement |
|---|---|
| **1. Configuration** | Add the jurisdiction to `ckm_jurisdictions`. Configure country-specific PCP variables. |
| **2. Population** | Execute the KOM-governed knowledge population strategy. |
| **3. Offline Generation** | Pre-generate all Offline Packs for the new jurisdiction. |
| **4. Ops Baseline** | Establish baseline metrics for the new country to tune the OPS anomaly detection alerts. |
| **5. Dark Launch** | Soft launch to local verification teams before public announcement. |


---

## 7. Platform Moderation & Support

### Support Operations
Haki Navigator is designed to be self-service. L1 Support handles edge cases where the UDRE cannot resolve a citizen's journey. Support agents do not give legal advice; they guide citizens to the correct CKM workflow or escalate missing knowledge to the Governance team via the Change Detection Framework.

### Moderation Operations
The OPS engine accepts free-text feedback from citizens. This data is subject to automated moderation. Any signal containing PII (Personally Identifiable Information), profanity, or hate speech is automatically dropped before aggregation. Moderation teams conduct weekly audits of the dropped signal queue to tune the filtering algorithms.

### Offline Pack Release Process
Offline Packs are critical infrastructure. They are not generated on the fly. 
When a major CKM update occurs, the system queues a background job to rebuild the affected Offline Packs. The SRE team monitors the `/admin/ckm` dashboard to ensure the pack size remains under the 50MB threshold for low-bandwidth environments. Once built, the new version hash is broadcast, prompting client devices to initiate delta-syncs.

---

## 8. Analytics & Long-Term Evolution

### Analytics Review
The platform does not use third-party tracking pixels. All analytics are generated internally via the UDRE Execution History and OPS telemetry. 
Platform Managers review the `ops_analytics_snapshots` monthly to determine which civic journeys are failing. If a workflow has a 40% abandonment rate at Step 3, the Product team is dispatched to investigate the UX, or the Governance team is dispatched to simplify the UDRE eligibility rules.

### Long-Term Platform Evolution
The frozen architecture guarantees that Haki Navigator will not suffer from code rot. Long-term evolution is achieved by expanding the taxonomy, enriching the UDRE action types, and adding new AI explainability models. Any proposal that requires modifying the core engines must undergo a formal Architecture Review against the original 25 phases.

---
**End of Platform Operations Manual**
