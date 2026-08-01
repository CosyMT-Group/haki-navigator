# Document 4: Data Governance Rules

## 1. Overview

To maintain the integrity of the Haki Navigator Universal Civic Operating System, strict data governance rules apply to all seed and operational data. This document outlines the protocols for updates, verification, expiry, corrections, and provenance.

## 2. Rule 1: Immutable Provenance

Every record inserted into the database must be traceable to a verified real-world source.
*   **Requirement:** A corresponding entry in `sys_configuration` (or a dedicated provenance table) must exist, detailing `source_name`, `source_url`, and `confidence_score`.
*   **Enforcement:** Automated pipeline checks will reject any payload lacking a valid provenance object.

## 3. Rule 2: Soft Deletion and Versioning

Historical civic data is critical. Records are never physically deleted.
*   **Requirement:** Use the `status` column (e.g., `entity_status = 'ARCHIVED'`) or `is_active = FALSE` to deprecate records.
*   **Enforcement:** The `sys_audit_log` automatically captures the `old_data` and `new_data` JSONB payloads via database triggers on every `UPDATE` or `DELETE` operation.

## 4. Rule 3: Verification Expiry

Data decays over time. Critical records have a defined lifespan.
*   **Requirement:** Datasets must define a `last_verified_date` and a `next_verification_due` date based on the Data Acquisition Strategy (Document 2).
*   **Enforcement:** A nightly CRON job will flag records past their verification due date, dropping their `confidence_score` by 10% per month until re-verified.

## 5. Rule 4: Correction Protocol

When erroneous data is identified (e.g., a misspelled ministry name or incorrect service fee), it must be corrected systematically.
*   **Requirement:** Corrections must be executed via the Data Population Engine pipeline, not manual SQL `UPDATE` statements in production.
*   **Enforcement:** The pipeline will generate an upsert statement, logging the correction reason and the authorising Data Steward in the audit log.

## 6. Rule 5: UUID Determinism

To ensure idempotent seed runs across different environments (dev, staging, prod), UUIDs for foundation data must be deterministic.
*   **Requirement:** Seed files (001–007) must use hardcoded, logically derived UUIDs (e.g., `a0000001-...` for countries, `org-ke-min-001` for ministries).
*   **Enforcement:** `ON CONFLICT (id) DO NOTHING` or `DO UPDATE` must be used in all seed files to prevent duplication on re-runs.
