# Haki Navigator — Global Trust Infrastructure
# Stage 3: The Global Trust Index
## A Scientifically Defensible Methodology for Trust Evolution, Scoring, and Comparability

*Classification: Foundational Research | Programme: GTI/GTIP | Status: Accepted*

---

## Preamble

A trust score that does not change is not a trust score — it is a label. The Global Trust Index (GTI) is a dynamic, evidence-driven scoring system that reflects the current state of an organization's trustworthiness at any given moment, and that evolves in response to new evidence, the passage of time, and changes in the operating environment. This document defines the methodology governing how trust scores are computed, how they increase and decrease, how confidence is represented, and how scores can be compared fairly across organizations, sectors, and geographies.

The GTI methodology must satisfy three master constraints simultaneously: it must be scientifically defensible (grounded in established principles of measurement theory, statistics, and behavioral science); it must be explainable (every score change must be traceable to specific evidence); and it must be fair (the methodology must not systematically advantage or disadvantage any class of organization).

---

## Part I: The Trust Score Architecture

### 1.1 Score Structure

Every organization assessed by the GTI carries a Trust Profile consisting of three layers:

**Layer 1 — Dimension Scores:** Five individual scores, one for each of the dimensions defined in Stage 2 (Competence, Integrity, Benevolence, Resilience, Legitimacy). Each dimension score ranges from 0 to 100.

**Layer 2 — Composite Trust Score (CTS):** A single aggregated score representing the overall trustworthiness of the organization, computed as the weighted average of the five dimension scores. The CTS ranges from 0 to 100.

**Layer 3 — Confidence Interval:** Every score — both dimension scores and the CTS — is accompanied by a confidence interval that represents the statistical uncertainty of the score given the volume, recency, and quality of the underlying evidence. A score of 72 ± 3 (high confidence) is fundamentally different from a score of 72 ± 18 (low confidence), and the platform must never present them as equivalent.

### 1.2 Score Initialization

When an organization is first assessed, its initial score is not zero. Zero implies verified untrustworthiness, which is a strong claim that requires evidence. An organization for which no evidence exists is assigned a score of "Unassessed" — a distinct state that is clearly communicated to users as meaning "insufficient evidence to score, not verified untrustworthy."

When initial evidence is collected, the score is initialized at the evidence-weighted mean of the applicable dimension scores, with a wide confidence interval reflecting the limited evidence base. As evidence accumulates, the confidence interval narrows.

---

## Part II: How Trust Increases

Trust increases when new evidence demonstrates performance that exceeds the organization's current score. The magnitude of the increase is determined by four factors:

**Factor 1 — Evidence Quality:** Higher-quality evidence (Category A operational data) produces larger score increases than lower-quality evidence (Category D self-reported data). The quality multiplier ranges from 1.0 (Category A) to 0.25 (Category D).

**Factor 2 — Evidence Volume:** A single positive data point produces a smaller increase than a sustained pattern of positive performance across many interactions. The volume multiplier is logarithmic: the first hundred data points produce a larger marginal increase than the second hundred, reflecting the principle of diminishing returns to evidence.

**Factor 3 — Consistency Duration:** Evidence of sustained positive performance over an extended period produces a larger increase than a brief period of high performance. The duration multiplier rewards organizations that maintain high standards over time, not those that perform well in short bursts.

**Factor 4 — Improvement Trajectory:** An organization whose performance is improving produces a larger score increase than one whose performance is stable at the same level, because an improving trajectory is predictive of future performance. Conversely, an organization whose performance is declining produces a smaller increase even if its absolute level remains high.

---

## Part III: How Trust Decreases

Trust decreases when new evidence demonstrates performance that falls below the organization's current score, or when a significant adverse event occurs. The methodology distinguishes between two types of trust decrease:

### 3.1 Gradual Decay

In the absence of new evidence, trust scores decay gradually over time. This reflects the epistemological reality that past performance becomes less predictive of current behavior as time passes. The decay function is:

- **Slow decay** for organizations with long, deep evidence bases: scores decay at approximately 2-3 points per year in the absence of new evidence.
- **Fast decay** for organizations with shallow evidence bases: scores decay at approximately 8-10 points per year in the absence of new evidence.
- **Sector-adjusted decay** for industries where operating conditions change rapidly (technology, logistics, healthcare): decay rates are accelerated to reflect the higher rate of change in the operating environment.

Decay applies to the score, not to the historical record. The historical record is preserved permanently for accountability purposes.

### 3.2 Event-Driven Decrease

When a verified adverse event occurs — a regulatory violation, a documented service failure, a confirmed complaint, a legal judgment — the trust score decreases immediately and proportionally to the severity of the event. The severity classification is:

| Severity Level | Description | Score Impact |
| :--- | :--- | :--- |
| **Level 1 — Minor** | Isolated operational failure, promptly resolved | -1 to -5 points |
| **Level 2 — Moderate** | Systematic operational failure or unresolved complaint | -5 to -15 points |
| **Level 3 — Serious** | Regulatory violation, deliberate misrepresentation, or harm to citizens | -15 to -30 points |
| **Level 4 — Critical** | Systematic misconduct, criminal activity, or catastrophic service failure | -30 to -60 points |

The score impact is moderated by the depth of the historical record: an organization with a long, strong history absorbs a Level 1 event with minimal impact, while an organization with a shallow history is more significantly affected by the same event.

---

## Part IV: Confidence and Evidence Weighting

### 4.1 Evidence Weighting by Quality

Evidence is weighted by its quality category before being incorporated into the score:

| Evidence Category | Weight |
| :--- | :--- |
| A — Operational Data | 1.00 |
| B — Verified Credentials | 0.75 |
| C — Structured Citizen Experience | 0.50 |
| D — Self-Reported Data | 0.25 |

### 4.2 Evidence Weighting by Recency

Evidence is also weighted by its recency. The recency function applies a half-life model: evidence loses half its weight every 18 months for most dimensions, with shorter half-lives for dimensions where operating conditions change rapidly (e.g., Reliability, Responsiveness) and longer half-lives for dimensions where change is slower (e.g., Authorization, Mandate Alignment).

### 4.3 Confidence Calculation

The confidence of a score is calculated as a function of the total quality-weighted, recency-weighted evidence volume. The confidence interval narrows as evidence accumulates and widens as evidence ages. The platform must display confidence intervals prominently and must not allow users to compare scores without surfacing the confidence differential.

---

## Part V: Recovery Methodology

Trust recovery is governed by three principles established in the Trust Constitution: it must be evidence-based, it must be proportional to the severity of the original failure, and it must require a sustained period of improved performance before full recovery is reflected.

The recovery function operates as follows:

**Step 1 — Acknowledgment:** The organization must formally acknowledge the failure and its impact. This is a prerequisite for recovery, not a contributor to the score itself.

**Step 2 — Corrective Action:** The organization must demonstrate verifiable corrective action. This produces a small initial score recovery, reflecting the reduction in the probability of recurrence.

**Step 3 — Sustained Performance:** The organization must demonstrate sustained performance at or above its pre-failure standard for a period proportional to the severity of the failure. Level 1 failures require 3 months of sustained performance; Level 4 failures require 24 months.

**Step 4 — Full Recovery:** After the sustained performance period is complete and the evidence base is sufficient, the score recovers to the level it would have reached had the failure not occurred, minus a permanent residual reduction that reflects the historical fact of the failure.

The permanent residual reduction is: Level 1: 0 points; Level 2: 1 point; Level 3: 3 points; Level 4: 8 points. This reflects the principle that serious failures are part of an organization's permanent record, even after recovery.

---

## Part VI: Comparability and Fairness

### 6.1 Sector Normalization

Raw trust scores are not directly comparable across sectors because the operating conditions, regulatory environments, and service complexity differ significantly. A hospital operating in a resource-constrained environment faces different challenges than a bank in a stable regulatory environment. The GTI applies sector normalization to produce Relative Trust Scores that are comparable within sectors, while preserving Absolute Trust Scores for cross-sector analysis.

### 6.2 Size Adjustment

Large organizations with millions of interactions per year generate vastly more evidence than small organizations with hundreds. The GTI must not systematically advantage large organizations simply because they have more data. The confidence interval mechanism addresses this: large organizations have narrower confidence intervals (more certainty), while small organizations have wider intervals (more uncertainty). The score itself is not adjusted for size, but the confidence representation ensures that users understand the differential certainty.

### 6.3 Geography Adjustment

Organizations operating in environments with limited digital infrastructure, lower regulatory capacity, or higher baseline service delivery challenges must not be penalized for structural factors beyond their control. The GTI applies a geography adjustment that benchmarks organizations against the performance distribution in their operating environment, not against a global absolute standard.

### 6.4 Uncertainty Representation

The GTI must never present a trust score as more certain than the evidence warrants. All scores must be accompanied by their confidence intervals. Scores with wide confidence intervals must be clearly labeled as "Low Confidence" to prevent users from treating uncertain scores as reliable assessments.

---

## Acceptance Review

**Criterion:** The methodology remains scientifically defensible.

**Assessment:** The GTI methodology is grounded in established principles of measurement theory (multi-dimensional scoring, confidence intervals), statistical inference (evidence weighting, recency decay, half-life models), and behavioral science (trajectory effects, severity classification). It addresses all required elements: trust evolution, increase mechanisms, decrease mechanisms, confidence representation, evidence weighting, historical weighting, recency, recovery, decay, uncertainty, explainability, comparability, and fairness. The methodology is transparent, auditable, and does not rely on opaque algorithmic black boxes.

**Verdict: ACCEPTED.** Proceeding to Stage 4.

---

*Document Status: Stage 3 Complete | Programme: GTI/GTIP Foundational Research*
