import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { capabilities, organizationCapabilities, organizations } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { requireOrgAccess } from "../_core/orgAccess";

// Reusable outside the Emergency domain by design (matches migration
// 0034's own stated intent) -- not namespaced under `emergency`.
export const capabilitiesRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Capability directory is temporarily unavailable" });
    return db.select().from(capabilities).where(eq(capabilities.isActive, true));
  }),

  listOrganizationsByCapability: publicProcedure
    .input(z.object({ capabilityKey: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Capability directory is temporarily unavailable" });

      const rows = await db
        .select({
          organizationId: organizations.id,
          canonicalName: organizations.canonicalName,
          orgType: organizations.orgType,
          verificationStatus: organizationCapabilities.verificationStatus,
          lastVerifiedAt: organizationCapabilities.lastVerifiedAt,
          sourceName: organizationCapabilities.sourceName,
        })
        .from(organizationCapabilities)
        .innerJoin(capabilities, eq(capabilities.id, organizationCapabilities.capabilityId))
        .innerJoin(organizations, eq(organizations.id, organizationCapabilities.organizationId))
        .where(and(eq(capabilities.key, input.capabilityKey), eq(organizationCapabilities.isActive, true)));

      return rows;
    }),

  // Org self-service claim path. Real and tested, but currently
  // unreachable in practice: organization_memberships has 0 rows in
  // production, so no user yet holds the "editor"-or-above membership
  // requireOrgAccess requires. This is intentional -- it activates the
  // moment membership population happens, a separate, already-known gap.
  claimForOrganization: protectedProcedure
    .input(z.object({
      organizationId: z.number().int(),
      capabilityKey: z.string(),
      sourceName: z.string().optional(),
      sourceUrl: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Capability directory is temporarily unavailable" });

      await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");

      const [capability] = await db.select().from(capabilities).where(eq(capabilities.key, input.capabilityKey)).limit(1);
      if (!capability) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown capability." });

      const [existing] = await db
        .select()
        .from(organizationCapabilities)
        .where(and(
          eq(organizationCapabilities.organizationId, input.organizationId),
          eq(organizationCapabilities.capabilityId, capability.id),
          eq(organizationCapabilities.isActive, true),
        ))
        .limit(1);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "This organization already has an active claim for this capability." });

      const [claim] = await db.insert(organizationCapabilities).values({
        organizationId: input.organizationId,
        capabilityId: capability.id,
        verificationStatus: "unverified",
        sourceName: input.sourceName ?? "Self-reported by organization",
        sourceUrl: input.sourceUrl,
      } as any).returning();

      return claim;
    }),

  verifyClaim: adminProcedure
    .input(z.object({
      organizationCapabilityId: z.number().int(),
      sourceName: z.string(),
      sourceUrl: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Capability directory is temporarily unavailable" });

      const [updated] = await db
        .update(organizationCapabilities)
        .set({
          verificationStatus: "verified",
          lastVerifiedAt: new Date(),
          sourceName: input.sourceName,
          sourceUrl: input.sourceUrl,
          updatedAt: new Date(),
        })
        .where(eq(organizationCapabilities.id, input.organizationCapabilityId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Capability claim not found." });

      return updated;
    }),

  retractClaim: protectedProcedure
    .input(z.object({ organizationCapabilityId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Capability directory is temporarily unavailable" });

      const [claim] = await db.select().from(organizationCapabilities).where(eq(organizationCapabilities.id, input.organizationCapabilityId)).limit(1);
      if (!claim) throw new TRPCError({ code: "NOT_FOUND", message: "Capability claim not found." });

      if (ctx.user.role !== "admin") {
        await requireOrgAccess(db, ctx.user.id, claim.organizationId, "editor");
      }

      const [updated] = await db
        .update(organizationCapabilities)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(organizationCapabilities.id, input.organizationCapabilityId))
        .returning();

      return updated;
    }),
});
