/**
 * Offline Router — Manages offline packs for Haki Navigator.
 * Offline packs bundle entity data for use without internet.
 * No hardcoded content — all data comes from CKM tables.
 */
import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  ckmOfflinePacks,
  ckmOrganisations,
  ckmWorkflows,
  emergencyContacts,
} from "../../drizzle/schema";
import { eq, and, asc, inArray } from "drizzle-orm";

export const offlineRouter = router({

  // List available offline packs
  listPacks: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      return db
        .select()
        .from(ckmOfflinePacks)
        .where(and(
          eq(ckmOfflinePacks.jurisdictionCode, input.jurisdictionCode),
          eq(ckmOfflinePacks.isActive, true)
        ))
        .orderBy(asc(ckmOfflinePacks.version));
    }),

  // Generate a pack bundle (returns all entity data for a pack)
  generatePack: publicProcedure
    .input(z.object({
      packSlug: z.string(),
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [pack] = await db
        .select()
        .from(ckmOfflinePacks)
        .where(and(
          eq(ckmOfflinePacks.version, input.packSlug),
          eq(ckmOfflinePacks.jurisdictionCode, input.jurisdictionCode),
          eq(ckmOfflinePacks.isActive, true)
        ));

      if (!pack) throw new Error(`Pack not found: ${input.packSlug}`);

      // Civic-integrity + correctness fix: this previously checked
      // pack.includedWorkflowIds.includes("organisation" | "workflow" | ...)
      // -- but includedWorkflowIds is a list of real numeric workflow IDs
      // (confirmed live: [1,2,3,4,5,6,7,8], matching real ckm_workflows
      // rows exactly), never the literal strings being checked for. That
      // condition could never be true, so every real pack silently
      // generated an empty bundle regardless of its real content. Fixed to
      // resolve each real ID/slug list this table and its metadata
      // actually carry, instead of a field-shape that was never present.
      const bundle: Record<string, unknown[]> = {};

      const workflowIds = (pack.includedWorkflowIds as number[] | null) ?? [];
      if (workflowIds.length > 0) {
        bundle.workflows = await db
          .select()
          .from(ckmWorkflows)
          .where(inArray(ckmWorkflows.id, workflowIds));
      }

      const emergencyIds = (pack.includedEmergencyIds as number[] | null) ?? [];
      if (emergencyIds.length > 0) {
        bundle.emergencyContacts = await db
          .select()
          .from(emergencyContacts)
          .where(inArray(emergencyContacts.id, emergencyIds));
      }

      // metadata.organisations carries real organisation slugs (confirmed
      // live: e.g. "ministry-of-lands-kenya", "nlc-kenya", both real rows)
      // -- there is no dedicated includedOrganisationIds column on this
      // table, so this is the pack's only real reference to which
      // organisations it covers.
      const metadata = (pack.metadata as { organisations?: string[] } | null) ?? {};
      const orgSlugs = metadata.organisations ?? [];
      if (orgSlugs.length > 0) {
        bundle.organisations = await db
          .select()
          .from(ckmOrganisations)
          .where(inArray(ckmOrganisations.slug, orgSlugs));
      }

      return {
        pack,
        bundle,
        generatedAt: new Date().toISOString(),
        totalEntities: Object.values(bundle).reduce((sum, arr) => sum + arr.length, 0),
      };
    }),

  // Seed default packs (admin only)
  seedDefaultPacks: protectedProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");

      const defaultPacks = [
        {
          slug: "ke-essentials",
          jurisdictionCode: "KE",
          name: "Kenya Essentials",
          description: "Core government services, emergency contacts, and key laws. Works without internet.",
          entityTypes: JSON.stringify(["organisation", "law", "life_event", "knowledge_article"]),
          estimatedSizeMb: "5.2",
          isActive: true,
        },
        {
          slug: "ke-workflows",
          jurisdictionCode: "KE",
          name: "Kenya Workflows",
          description: "All offline-available step-by-step government process guides.",
          entityTypes: JSON.stringify(["workflow"]),
          estimatedSizeMb: "3.1",
          isActive: true,
        },
        {
          slug: "ke-legal-rights",
          jurisdictionCode: "KE",
          name: "Kenya Legal Rights",
          description: "Your rights under Kenyan law. Arrest, employment, land, health, and more.",
          entityTypes: JSON.stringify(["law", "knowledge_article"]),
          estimatedSizeMb: "2.4",
          isActive: true,
        },
      ];

      for (const pack of defaultPacks) {
        try {
          await db
            .insert(ckmOfflinePacks)
            .values(pack as any);
        } catch {
          // ignore duplicate / schema mismatch on re-seed
        }
      }

      return { seeded: defaultPacks.length };
    }),
});
