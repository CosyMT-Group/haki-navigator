# Trust Intelligence Infrastructure (TII)
# Institutional Knowledge Guide

*Date: 2026-06-28*

---

## 1. Purpose
This document serves as the permanent memory for the engineering and architecture of the Trust Intelligence Infrastructure. It is designed to allow future developers to inherit, maintain, and extend the system without requiring access to the original creators.

## 2. Core Architectural Boundaries

The system is built on a strict separation of concerns. Do not violate these boundaries.

| Component | Responsibility | Boundary Constraint |
| :--- | :--- | :--- |
| **OPS Telemetry** | High-speed data ingestion. | Append-only. Never mutate historical signals. |
| **UDRE Engine** | Mathematical calculation. | Never write directly to the database; output to materialized views. |
| **CKM Taxonomy** | Configuration and metadata. | Never hardcode categories in React or Node.js. |
| **React UI** | Presentation layer. | Strictly read-only for trust data. Never perform calculations in the client. |

## 3. The Mathematics of Trust

Future engineers must understand that trust in this system is not an average of 1-to-5 star ratings. It is a calculated probability.

The core equation relies on three factors:
1.  **Recency:** A signal from yesterday is mathematically heavier than a signal from last year. This is handled by the `tii_recency_decay` UDRE rule.
2.  **Volume:** 10,000 successful transactions yield a higher *Confidence Interval* than 10 successful transactions.
3.  **Context:** An organization's score is normalized against its sector baseline. An absolute score of 70% might be "Excellent" in a difficult sector, but "Failing" in an easy one.

## 4. Anti-Patterns to Avoid

Future developers must actively resist the following common software engineering impulses:

*   **Anti-Pattern 1: "Let's use an LLM to summarize the reviews."**
    *   *Why it fails:* LLMs hallucinate. In civic infrastructure, hallucinating a regulatory failure is a catastrophic legal liability.
    *   *Correct Approach:* Use the deterministic AIE pattern (Iteration 15) which maps specific mathematical variances to pre-approved CKM text templates.
*   **Anti-Pattern 2: "Let's calculate the score on page load to ensure it's real-time."**
    *   *Why it fails:* It will destroy the database under load.
    *   *Correct Approach:* Trust changes slowly. Rely on the nightly/hourly materialized views. Read-only speed is more important than to-the-second accuracy.
*   **Anti-Pattern 3: "Let's add a quick 'flag' column to the users table for trust admins."**
    *   *Why it fails:* It violates the CKM/PCP architecture.
    *   *Correct Approach:* Use the established RBAC system within the Platform Control Plane.

## 5. Extending the Capability

When adding new dimensions or metrics in the future:
1.  Define the new metric in the CKM taxonomy.
2.  Update the UDRE ruleset to recognize the new taxonomy tag.
3.  Ensure the external API gateway is updated to accept the new payload structure.
4.  Do not alter the underlying `opsTelemetry` database schema.

## 6. Full Certification Suite

The complete 15-document TII Completion Constitution is available in `references/`. The master certification document, which consolidates all compliance domains, is `TII-COMPLETION-15-FINAL-DECLARATION.md`.

| # | Document | Domain |
|---|---|---|
| 09 | `TII-COMPLETION-09-SECURITY-AUDIT.md` | Security |
| 10 | `TII-COMPLETION-10-PRIVACY-IMPACT.md` | Privacy |
| 11 | `TII-COMPLETION-11-ETHICS-COMPLIANCE.md` | Ethics |
| 12 | `TII-COMPLETION-12-GLOBAL-READINESS.md` | Global Readiness |
| 15 | `TII-COMPLETION-15-FINAL-DECLARATION.md` | Master Certification |
