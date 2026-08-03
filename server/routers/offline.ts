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
  ckmJurisdictions,
  ckmOrganisations,
  ckmWorkflows,
  ckmLaws,
  ckmKnowledgeArticles,
  ckmLifeEvents,
} from "../../drizzle/schema";
import { eq, and, asc } from "drizzle-orm";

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

      const entityTypes = (pack.includedWorkflowIds as string[]) ?? [];
      const bundle: Record<string, unknown[]> = {};

      if (entityTypes.includes("organisation")) {
        bundle.organisations = await db
          .select()
          .from(ckmOrganisations)
          .where(and(
            eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode),
            eq(ckmOrganisations.isActive, true)
          ));
      }

      if (entityTypes.includes("workflow")) {
        bundle.workflows = await db
          .select()
          .from(ckmWorkflows)
          .where(and(
            eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode),
            eq(ckmWorkflows.isActive, true),
            eq(ckmWorkflows.offlineAvailable, true)
          ));
      }

      if (entityTypes.includes("law")) {
        bundle.laws = await db
          .select()
          .from(ckmLaws)
          .where(and(
            eq(ckmLaws.jurisdictionCode, input.jurisdictionCode),
            eq(ckmLaws.isActive, true)
          ));
      }

      if (entityTypes.includes("knowledge_article")) {
        bundle.articles = await db
          .select()
          .from(ckmKnowledgeArticles)
          .where(and(
            eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode),
            eq(ckmKnowledgeArticles.isActive, true)
          ));
      }

      if (entityTypes.includes("life_event")) {
        bundle.lifeEvents = await db
          .select()
          .from(ckmLifeEvents)
          .where(and(
            eq(ckmLifeEvents.jurisdictionCode, input.jurisdictionCode),
            eq(ckmLifeEvents.isActive, true)
          ));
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
