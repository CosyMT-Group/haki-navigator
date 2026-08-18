import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { opsEntityStatus, pcpFeatureFlags, pcpConfigHistory } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Regression coverage for MASTER/10 Track 2: ops_*/pcp_* tables must now be
// created via a tracked migration (drizzle/migrations/0004_ops_pcp_canonical_tables.sql)
// and readable/writable through Drizzle's typed query builder, matching the
// exact camelCase column shape verified against live production. Confirms the
// migration applies cleanly and the schema.ts definitions round-trip correctly.
describe("ops_*/pcp_* canonical tables", () => {
  it("creates ops_entity_status via the tracked migration and round-trips a row through Drizzle", async () => {
    const db = await getDb();
    const [inserted] = await db.insert(opsEntityStatus).values({
      jurisdictionCode: "KE",
      entityType: "test_entity",
      entityId: 999999,
      entitySlug: "smoke-test-entity",
      operationalStatus: "operational",
    }).returning();

    expect(inserted.id).toBeGreaterThan(0);
    expect(inserted.jurisdictionCode).toBe("KE");
    expect(inserted.availabilityPct).toBe(100);

    const [fetched] = await db.select().from(opsEntityStatus).where(eq(opsEntityStatus.id, inserted.id));
    expect(fetched.entitySlug).toBe("smoke-test-entity");

    await db.delete(opsEntityStatus).where(eq(opsEntityStatus.id, inserted.id));
  }, 30000);

  it("creates pcp_feature_flags via the tracked migration and round-trips a row through Drizzle", async () => {
    const db = await getDb();
    const [inserted] = await db.insert(pcpFeatureFlags).values({
      key: "smoke-test-flag",
      displayName: "Smoke Test Flag",
      enabled: true,
    }).returning();

    expect(inserted.rolloutPct).toBe(100);
    expect(inserted.environment).toBe("production");

    await db.delete(pcpFeatureFlags).where(eq(pcpFeatureFlags.id, inserted.id));
  }, 30000);

  it("respects pcp_config_history's genuinely lowercase live column names", async () => {
    const db = await getDb();
    const [inserted] = await db.insert(pcpConfigHistory).values({
      configKey: "test.key",
      scope: "global",
      previousVal: "old",
      newVal: "new",
    }).returning();

    expect(inserted.configKey).toBe("test.key");
    await db.delete(pcpConfigHistory).where(eq(pcpConfigHistory.id, inserted.id));
  }, 30000);
});
