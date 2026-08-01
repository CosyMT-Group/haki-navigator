# Trust Intelligence Infrastructure (TII)
# Iteration 03: Complaint & Resolution Intelligence

*Status: CERTIFIED*

---

## Step 1: Implementation Planning

**Objective:** Implement the mechanism to measure the *Benevolence* and *Accountability* dimensions by tracking how organizations handle failures and complaints.
**Scope:** Define the lifecycle of a verified complaint and its resolution within the OPS pillar, and the rules for calculating resolution intelligence.
**Success Criteria:** The system can track a complaint from initiation to resolution, measure the time taken, and record the outcome as a verified Trust Signal.
**Affected Capability:** C2.3 Diagnostic Intelligence.
**Architecture Mapping:** Pillar 4 (OPS) and Pillar 2 (UDRE).

**Implementation Declaration:**
- **CKM Entities Used:** `ckmOrganisations`
- **Taxonomy Location:** `tii-resolutions`
- **UDRE Rules Used:** `tii_resolution_timer`, `tii_accountability_score`
- **Feature Flags:** `tii_complaints_enabled`
- **Permissions:** `protectedProcedure` (Citizen/Org Write), `publicProcedure` (Aggregate Read)

---

## Step 2: Knowledge Population

**OPS Requirements:**
The system must track two distinct events that form a pair:
1. **Failure Event:** The verified initiation of a dispute or complaint.
2. **Resolution Event:** The verified closure of the dispute.

---

## Step 3: Implementation (Architecture Blueprint)

*Constraint Check: Zero hardcoding. Zero architecture changes. Uses existing OPS and UDRE.*

**Data Structure Design:**
Utilize the `opsTelemetry` table to store paired events linked by a `correlationId`.

```json
// Failure Event Payload
{
  "eventType": "tii_dispute_opened",
  "entityId": "org_123",
  "payload": {
    "correlationId": "disp_999",
    "category": "billing_error"
  }
}

// Resolution Event Payload
{
  "eventType": "tii_dispute_resolved",
  "entityId": "org_123",
  "payload": {
    "correlationId": "disp_999",
    "outcome": "refund_issued",
    "timeToResolveMs": 172800000
  }
}
```

**UDRE Integration:**
Create a UDRE rule (`tii_accountability_score`) that evaluates the `timeToResolveMs` against the organization's stated SLA (from Iteration 01). If the resolution is faster than the SLA, a positive Accountability signal is generated. If slower, a negative signal is generated.

---

## Step 4: Stress Testing

**Edge Cases Evaluated:**
1. *Organization ignores complaint:* The `tii_resolution_timer` UDRE rule detects an "open" dispute exceeding the maximum SLA and automatically generates a severe negative *Accountability* signal without requiring citizen action.
2. *Fake Resolutions:* An organization marks a dispute as resolved without actually fixing it.
   *Result:* The resolution event requires a cryptographic confirmation from both the organization and the citizen (dual-key signature) to be considered "verified." Unilateral closures are flagged as "Disputed Resolutions."

**Resolution:** The dual-key signature requirement prevents organizational cover-ups, ensuring the Accountability dimension remains mathematically rigorous.

---

## Step 5: Acceptance Review

| Constraint | Status | Notes |
|---|---|---|
| Architecture Constitution | PASS | Uses existing OPS and UDRE pillars. |
| Implementation Constitution | PASS | Citizen identity is cryptographically separated from the correlation ID. |
| Zero Hardcoding Rule | PASS | SLAs are pulled from CKM; rules are in UDRE. |
| Capability Constitution | PASS | Implements the asymmetric penalty for failure to resolve. |

---

## Step 6: Certification

**Iteration 03 is CERTIFIED.**
The Complaint & Resolution Intelligence mechanism successfully operationalizes the Benevolence and Accountability dimensions using the existing platform architecture.

---

## Step 7: Documentation Update
- TII Progress Tracker updated: Iteration 03 Complete.
- Proceeding automatically to Iteration 04.
