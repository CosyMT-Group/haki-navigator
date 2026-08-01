# Haki Navigator — Capability Development Framework
# GATE 6: Measurement Framework
## What Trust Actually Measures

*Classification: CDF Foundational Gate | Status: CERTIFIED*

---

## Overview

Trust is not a single variable; it is a multi-dimensional construct. This framework defines the specific dimensions of organizational behavior that are measured, the evidence required to measure them, what is explicitly excluded from measurement, and the mechanisms that prevent manipulation.

---

## 1. The Five Dimensions of Organizational Trust

The framework measures trust across five independent dimensions. An organization can score highly on one dimension and poorly on another.

### Dimension 1: Competence (Can they do it?)
Competence measures the organization's ability to deliver its core value proposition reliably and to the required standard.
- **Service Reliability:** Uptime, availability, completion rates.
- **Outcome Quality:** Error rates, defect rates, success rates.
- **Responsiveness:** Time to acknowledge, time to resolve, queue times.

### Dimension 2: Integrity (Are they honest?)
Integrity measures the alignment between the organization's claims and its actions, and its adherence to ethical and legal standards.
- **Claim Accuracy:** The gap between advertised service levels and actual service levels.
- **Compliance:** Adherence to regulatory requirements, licensing, and legal standards.
- **Transparency:** Proactive disclosure of terms, costs, and performance data.

### Dimension 3: Benevolence (Do they care?)
Benevolence measures the degree to which the organization prioritizes the well-being of its stakeholders over short-term extraction.
- **Dispute Resolution:** How the organization handles complaints (fairness, speed, compensation).
- **Accessibility:** Usability across different demographics, languages, and abilities.
- **Extractive Behavior:** Incidence of hidden fees, forced continuity, or predatory practices (measured inversely).

### Dimension 4: Resilience (Can they survive stress?)
Resilience measures the organization's ability to maintain performance under adverse conditions and recover from failure.
- **Stress Performance:** Variance in service quality during peak load or crisis.
- **Recovery Speed:** Time to restore normal operations after a failure.
- **Corrective Action:** Evidence of systemic changes implemented after a failure.

### Dimension 5: Accountability (Do they take responsibility?)
Accountability measures the organization's willingness to accept the consequences of its actions.
- **Acknowledgment:** Public recognition of failures or breaches.
- **Redress:** Provision of compensation or remedy without requiring legal coercion.
- **Information Sovereignty:** Respect for user data rights and privacy controls.

---

## 2. What Counts: The Evidence Hierarchy

The framework weights evidence based on its provenance and difficulty of manipulation.

**Tier 1: Cryptographically Verified Operational Data (Highest Weight)**
- System-generated transaction logs (e.g., actual delivery times, API uptime).
- Verified payment and fulfillment records.
- Immutable public records (e.g., court judgments, formal regulatory sanctions).

**Tier 2: Provenance-Anchored Experience Data (High Weight)**
- Feedback cryptographically linked to a verified transaction.
- Structured diagnostic reports from verified users.
- Resolution logs confirmed by both the organization and the user.

**Tier 3: Verified Third-Party Certifications (Medium Weight)**
- Active ISO certifications, professional licenses, and regulatory permits.
- Independent audit reports from verified auditors.
*(Note: These measure capacity, not daily performance, hence medium weight).*

---

## 3. What Never Counts: Explicit Exclusions

To maintain the integrity of the measurement, the following inputs are structurally excluded from the calculation:

1. **Unverified Sentiment:** Star ratings, NPS scores, or text reviews that cannot be cryptographically linked to a specific, verified interaction.
2. **Marketing Spend:** Advertising volume, brand presence, or commercial relationships with the platform.
3. **Self-Reported Intentions:** Corporate social responsibility statements, value declarations, or promises of future behavior that are not backed by operational data.
4. **Social Media Engagement:** Follower counts, likes, shares, or virality metrics.
5. **Organization Size/Age:** Longevity and scale are not proxies for trustworthiness; a new SME must be able to prove its trustworthiness as effectively as a century-old multinational.

---

## 4. Manipulation Prevention Mechanisms

The measurement framework is designed under the assumption of adversarial conditions.

### 4.1 The Provenance Requirement
No signal can affect a trust score unless its origin can be cryptographically verified. This structurally eliminates bot farms, click farms, and coordinated anonymous review attacks.

### 4.2 The Recency Decay Function
Trust decays over time. An organization cannot coast on historical excellence. The weighting of evidence decays exponentially; a verified operational success from yesterday carries significantly more weight than one from three years ago. This prevents organizations from "banking" trust and then degrading service.

### 4.3 The Confidence Interval
Every dimension score is presented with a confidence interval. An organization with 10 verified interactions and an organization with 10,000 verified interactions might both have a 95% Competence score, but the former will have a wide confidence interval (e.g., ±15%) and the latter a narrow one (e.g., ±1%). This prevents small-sample manipulation.

### 4.4 The Asymmetric Penalty
Consistent with First Principle 2, negative operational signals (failures, breaches, regulatory sanctions) carry disproportionate weight compared to routine positive signals. Recovery requires sustained positive behavior over time, not a single compensatory act.

### 4.5 Contextual Normalization
Performance is normalized against sector and geographic benchmarks. A 24-hour response time might be excellent for a rural municipality but failing for a digital bank. Normalization prevents cross-sector gaming and ensures fair comparison.

---

## Measurement Framework Review

**Criterion — What trust actually measures:** PASS. Defined across five distinct dimensions (Competence, Integrity, Benevolence, Resilience, Accountability).

**Criterion — What should count:** PASS. Defined via a three-tier evidence hierarchy prioritizing verified operational data.

**Criterion — What should never count:** PASS. Explicitly excludes unverified sentiment, marketing, self-reporting, and social metrics.

**Criterion — How manipulation is prevented:** PASS. Addressed via provenance requirements, recency decay, confidence intervals, asymmetric penalties, and normalization.

**Gate 6 Certification: CERTIFIED.** Proceeding to Gate 7.

---

*CDF Gate 6 Complete | Status: CERTIFIED*
