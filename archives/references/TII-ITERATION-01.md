# Trust Intelligence Infrastructure (TII)
# Iteration 01: Organizational Trust Profiles

*Status: CERTIFIED*

---

## Step 1: Implementation Planning

**Objective:** Extend the Canonical Knowledge Model (CKM) to support Trust Profiles for every organization, establishing the baseline expectation data structure required for trust measurement.
**Scope:** Definition of the Trust Profile schema extension within the existing CKM pattern, establishing the links between an organization, its regulatory obligations, and its public claims.
**Success Criteria:** An organization can have a fully defined Trust Profile containing its baseline expectations, completely separate from its operational performance data.
**Affected Capability:** C1.1 Pre-Engagement Verification (Baseline).
**Architecture Mapping:** Pillar 1 (CKM).

**Implementation Declaration:**
- **CKM Entities Used:** `ckmOrganisations`, `ckmTaxonomy`, `ckmLaws`
- **Taxonomy Location:** `tii-profiles`
- **UDRE Rules Used:** None (Data layer only)
- **Feature Flags:** `tii_profiles_enabled`
- **Permissions:** `adminProcedure` (Write), `publicProcedure` (Read)

---

## Step 2: Knowledge Population

**CKM Requirements:**
To measure trust, the system must know what the organization is *supposed* to do. The CKM must be populated with:
1. **Service Level Agreements (SLAs):** The organization's stated response times, resolution times, and availability guarantees.
2. **Regulatory Mappings:** Links between the organization and the specific laws (`ckmLaws`) that govern its operations.
3. **Mandatory Certifications:** Required licenses and their expiration dates.

*Note: No code is written here. This defines the data payload required for the CKM.*

---

## Step 3: Implementation (Architecture Blueprint)

*Constraint Check: Zero hardcoding. Zero architecture changes. Uses existing CKM.*

**Data Structure Design (Within existing schema pattern):**
The Trust Profile is implemented as a structured JSON payload within the existing `ckmOrganisations.metadata` field, avoiding schema modifications while adhering to the CKM structure.

```json
// Example metadata payload for ckmOrganisations
{
  "tiiProfile": {
    "slas": [
      { "serviceId": "srv_123", "metric": "response_time", "target": "24h" },
      { "serviceId": "srv_123", "metric": "resolution_time", "target": "7d" }
    ],
    "regulatoryObligations": ["law_456", "law_789"],
    "certifications": [
      { "type": "ISO9001", "status": "active", "expiry": "2027-12-31" }
    ]
  }
}
```

**API Integration:**
Extend the existing `ckm.getOrganisation` tRPC procedure to parse and return the `tiiProfile` metadata object when the `tii_profiles_enabled` feature flag is active.

---

## Step 4: Stress Testing

**Edge Cases Evaluated:**
1. *Organization has no SLAs:* The profile defaults to sector-average SLAs defined in the taxonomy.
2. *Expired certifications:* The system flags the profile as "Non-Compliant Baseline" before operational data is even considered.
3. *Gaming:* Can an organization set its SLAs to 10 years to ensure it never fails? Yes, but the system will display the SLA alongside the sector average, making the manipulation obvious to citizens.

**Resolution:** The design is resilient. By storing expectations in the CKM, the system creates a rigid baseline that the organization cannot dynamically alter to hide poor performance.

---

## Step 5: Acceptance Review

| Constraint | Status | Notes |
|---|---|---|
| Architecture Constitution | PASS | Uses existing CKM metadata field. No new tables. |
| Implementation Constitution | PASS | Read-only for citizens. Admin write only. |
| Zero Hardcoding Rule | PASS | SLAs and obligations are data, not code. |
| Capability Constitution | PASS | Establishes the baseline for trust measurement. |

---

## Step 6: Certification

**Iteration 01 is CERTIFIED.**
The Organizational Trust Profile provides the essential "Expectation Baseline" required for trust measurement, utilizing the existing CKM architecture without modification.

---

## Step 7: Documentation Update
- TII Progress Tracker updated: Iteration 01 Complete.
- Proceeding automatically to Iteration 02.
