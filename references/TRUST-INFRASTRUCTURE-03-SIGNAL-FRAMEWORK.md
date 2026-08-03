# Haki Navigator Trust Infrastructure
## Document 3: Global Trust Signal Framework

*Status: CERTIFIED AND FROZEN*

---

### 1. Purpose
This framework defines the taxonomy, hierarchy, and cryptographic requirements for every data point capable of altering an organizational Trust Score. It establishes the rigid boundary between verified operational reality and subjective sentiment.

### 2. The Evidence Hierarchy (Weighting & Ranking)

Signals are ranked by their cryptographic provenance and independence from the measured organization. Higher-tier signals carry exponentially more weight in the UDRE scoring algorithm.

| Tier | Signal Category | Description | Cryptographic Requirement | Weight Multiplier |
| :--- | :--- | :--- | :--- | :---: |
| **Tier 1** | **Independent System Telemetry** | Automated data from independent third-party systems (e.g., payment gateways, logistics APIs, government registries). | Third-party API signature | 10x |
| **Tier 2** | **Verified Platform Interactions** | Actions executed directly through the Haki Navigator infrastructure (e.g., a citizen completing a digital workflow). | Platform internal hash | 5x |
| **Tier 3** | **Self-Reported Operational Data** | Telemetry pushed by the organization's own internal systems via API. | Org private key signature | 2x |
| **Tier 4** | **Verified Human Claims** | Factual assertions (not opinions) made by citizens whose identity is cryptographically verified (e.g., "The office was closed at 2 PM"). | Citizen wallet signature | 1x |
| **Tier 5** | **Subjective Sentiment** | Star ratings, text reviews, opinions. | N/A | **0x (QUARANTINED)** |

### 3. Comprehensive Signal Taxonomy

The infrastructure categorizes signals into five primary domains, mapping directly to the Universal Trust Model.

#### A. Competence & Reliability Signals
*   **Service Velocity:** Time from request initiation to completion (compared to SLA baseline).
*   **Success Rate:** Ratio of successfully completed workflows vs. abandoned/failed workflows.
*   **Uptime/Availability:** Digital system uptime or physical office open hours compliance.
*   **Consistency:** Variance in delivery times across the trailing 90 days.

#### B. Integrity & Compliance Signals
*   **Regulatory Status:** Active, suspended, or revoked licenses (Tier 1).
*   **Audit Results:** Pass/fail status of mandatory financial or operational audits.
*   **Legal History:** Court judgments, fines, or regulatory sanctions.
*   **Data Breach Events:** Verified security incidents.

#### C. Accountability & Responsiveness Signals
*   **Complaint Acknowledgment Time:** Velocity of initial response to a verified issue.
*   **Complaint Resolution Rate:** Percentage of issues resolved to the citizen's documented satisfaction.
*   **Escalation Rate:** Frequency with which issues are escalated to regulators or ombudsmen.
*   **Refund/Compensation Velocity:** Time taken to execute financial restitution when required.

#### D. Fairness & Inclusivity Signals
*   **Geographic Variance:** Discrepancies in service velocity between urban and rural areas.
*   **Accessibility Compliance:** Verified adherence to digital (WCAG) or physical accessibility standards.
*   **Economic Variance:** Discrepancies in service quality based on the economic status of the service area.

#### E. Resilience Signals
*   **Mean Time to Recovery (MTTR):** Speed of restoring service after a verified outage.
*   **Crisis Performance:** Telemetry gathered during declared emergencies or systemic shocks.

### 4. The Inclusion/Exclusion Mandate

**Signals that MUST influence trust:**
*   Any data point that is factual, binary (happened/didn't happen), timestamped, and cryptographically signed.
*   Data that measures the delta between an organization's stated promise and its actual execution.

**Signals that MUST NEVER influence trust:**
*   Anonymous reviews.
*   Subjective text (e.g., "The staff was rude").
*   Social media sentiment or viral outrage.
*   Marketing spend or PR campaigns.
*   Any signal lacking a cryptographic `provenanceHash`.
