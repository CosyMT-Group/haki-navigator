-- Deferred Work Audit remediation, Phase 1 follow-up. addEdge's own logic
-- already checks-then-inserts to avoid duplicate edges, but that check is
-- not race-safe without a real DB constraint to back it -- this makes the
-- 1:1 real, matching the dedup intent the original (invalid) MySQL
-- "INSERT IGNORE" was reaching for.
CREATE UNIQUE INDEX IF NOT EXISTS gov_knowledge_edges_unique
  ON gov_knowledge_edges ("fromEntityType", "fromEntityId", "toEntityType", "toEntityId", "relationshipType")
  WHERE "isActive" = TRUE;
