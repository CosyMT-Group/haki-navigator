# Trust Intelligence Infrastructure (TII)
# Privacy Impact Assessment
*Date: 2026-06-28*

---

## 1. Executive Summary

This Privacy Impact Assessment (PIA) evaluates the Trust Intelligence Infrastructure (TII) to ensure it complies with the Privacy by Design principles established in the Ethics Charter (Stage 11). The TII is designed to measure organizational performance without compromising citizen anonymity.

## 2. Data Minimization & Anonymization

**Status: PASS**

The core innovation of the TII is the separation of the *observer* from the *observation*.
*   **Signal Decoupling:** When a citizen completes a civic workflow, the operational telemetry (e.g., wait time, outcome) is recorded. However, the citizen's identity is cryptographically severed from the signal before it enters the `opsTelemetry` store.
*   **Export Sanitization:** Any data exported for organizational analytics (Iteration 10) is strictly aggregated. Fields such as `correlationId` and `provenanceHash` are stripped, making it mathematically impossible for an organization to deanonymize the source of a specific trust signal.

## 3. Citizen Data Sovereignty

**Status: PASS**

*   **Verifiable Credentials:** The implementation of W3C Verifiable Credentials (Iteration 18) ensures that any trust score associated with a citizen's specific interaction is owned by the citizen, not locked in a proprietary database.
*   **Opt-In Telemetry:** While baseline operational data (e.g., server uptime) is collected automatically, specific citizen experience feedback (e.g., effort scores) requires explicit opt-in.

## 4. Subjective Text Quarantine

**Status: PASS**

*   **Qualitative Context:** The system structurally excludes subjective text from mathematical scoring (Iteration 13). This prevents the inadvertent collection and processing of Personally Identifiable Information (PII) that citizens often include in free-text reviews. Subjective text is treated strictly as "Qualitative Context" and is subject to automated PII redaction before display.

## 5. Conclusion

The TII successfully balances the need for rigorous organizational accountability with the absolute requirement for citizen privacy. It is fully compliant with the ethical and legal standards required for Digital Public Infrastructure.
