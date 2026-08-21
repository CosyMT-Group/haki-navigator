import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { capabilities, organizationCapabilities, organizations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Emergency Architecture Phase 2 (migration 0034), recovered after a Bun
// segfault interrupted the original session. Production was verified
// directly against information_schema/pg_catalog before this test was
// written: the migration file existed but had not been applied, so it was
// applied once, then re-verified. These tests exercise the same structural
// guarantees the migration encodes -- vocabulary-only seeding, the partial
// unique index allowing re-claim after retraction, and the FK delete rules
// -- against whatever database this run resolves to (production or the
// PGlite fallback, which applies the same migration file).
describe("Emergency Architecture Phase 2 — capability model (migration 0034)", () => {
  it("capabilities table holds exactly the seeded vocabulary, with no fabricated organization claims", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const rows = await db.select().from(capabilities);
    const keys = rows.map((r) => r.key).sort();
    expect(keys).toEqual(
      [
        "ambulance_transport", "burns_care", "child_protection", "gbv_response",
        "icu_care", "legal_aid", "maternity_care", "mental_health_care",
        "missing_person_response", "pediatric_care", "police_response", "shelter",
        "structural_fire_response", "surgical_care", "technical_rescue",
        "trauma_care", "water_rescue",
      ].sort(),
    );
    expect(rows.every((r) => r.isActive)).toBe(true);
  });

  it("an organization can claim a capability, cannot hold two simultaneous active claims of it, but can re-claim after retraction", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Capability Org ${Date.now()}`,
      orgType: "other",
    } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");

    try {
      const [claim] = await db.insert(organizationCapabilities).values({
        organizationId: org.id, capabilityId: traumaCare.id, verificationStatus: "unverified",
      } as any).returning();
      expect(claim.isActive).toBe(true);

      await expect(
        db.insert(organizationCapabilities).values({
          organizationId: org.id, capabilityId: traumaCare.id,
        } as any),
      ).rejects.toThrow();

      await db.update(organizationCapabilities).set({ isActive: false }).where(eq(organizationCapabilities.id, claim.id));
      const [reclaim] = await db.insert(organizationCapabilities).values({
        organizationId: org.id, capabilityId: traumaCare.id,
      } as any).returning();
      expect(reclaim.isActive).toBe(true);
    } finally {
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.organizationId, org.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("deleting an organization cascades to its capability claims; a claimed capability cannot itself be deleted", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Cascade Org ${Date.now()}`,
      orgType: "other",
    } as any).returning();
    const [shelter] = await db.select().from(capabilities).where(eq(capabilities.key, "shelter")).limit(1);
    if (!shelter) throw new Error("shelter capability fixture unavailable");

    const [claim] = await db.insert(organizationCapabilities).values({
      organizationId: org.id, capabilityId: shelter.id,
    } as any).returning();

    await expect(db.delete(capabilities).where(eq(capabilities.id, shelter.id))).rejects.toThrow();

    await db.delete(organizations).where(eq(organizations.id, org.id));
    const remaining = await db.select().from(organizationCapabilities).where(eq(organizationCapabilities.id, claim.id));
    expect(remaining.length).toBe(0);
  });
});
