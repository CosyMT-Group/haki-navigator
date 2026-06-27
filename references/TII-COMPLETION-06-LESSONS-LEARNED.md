# Trust Intelligence Infrastructure (TII)
# Lessons Learned Report

*Date: 2026-06-28*

---

## 1. Architectural Lessons

**Lesson 1: The 5-Pillar Architecture is Turing Complete for Civic Tech.**
*   *Observation:* We anticipated needing a dedicated "Trust Engine" database or a separate microservice for scoring.
*   *Reality:* The existing combination of CKM (expectations), OPS (reality), and UDRE (evaluation) proved perfectly capable of handling complex, multi-dimensional trust mathematics without modification.
*   *Action:* Maintain the strict Architecture Freeze. The core design is highly resilient.

**Lesson 2: Zero Hardcoding Forces Better Engineering.**
*   *Observation:* Moving decay rates, dimension weights, and taxonomy definitions out of code and into the CKM/UDRE configurations initially felt slower during development.
*   *Reality:* It resulted in a vastly superior product. Non-technical policy experts can now adjust how trust is calculated (e.g., changing the half-life of a complaint from 90 to 120 days) without a code deployment.

## 2. Implementation Lessons

**Lesson 3: Provenance is Hard, but Mandatory.**
*   *Observation:* Requiring a cryptographic `provenanceHash` for every trust signal (Iteration 02) complicates external API integrations.
*   *Reality:* Without it, the system degrades into Yelp. The friction of implementing strict provenance is the exact mechanism that prevents Sybil attacks and fake reviews. Do not compromise on this.

**Lesson 4: Subjective Text is Toxic to Mathematics.**
*   *Observation:* Citizens want to write reviews.
*   *Reality:* Unstructured text cannot be reliably quantified without introducing LLM hallucination risks.
*   *Action:* Iteration 13 successfully quarantined subjective text as "Qualitative Context," displaying it alongside the score but structurally preventing it from influencing the mathematics. This pattern must be preserved.

## 3. Operational Lessons

**Lesson 5: Read-Only Rules Save the Database.**
*   *Observation:* Calculating a 5-dimensional score with confidence intervals across 5 years of telemetry for 10,000 organizations is computationally heavy.
*   *Reality:* If we allowed the citizen UI to trigger these calculations on the fly, the database would crash.
*   *Action:* The strict reliance on asynchronous batch processing and materialized views (Iteration 04, 19) is the only way this system survives in production.
