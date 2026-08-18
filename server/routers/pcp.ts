/**
 * Platform Control Plane (PCP) Router
 * Phase 25: Feature Flags, Remote Config, Kill Switches, Announcements, Experiments
 * Operational control only. No business logic.
 *
 * Reconciled 2026-08-17 against verified live production schema
 * (haki-transfer-package/ARCHIVE/CANONICAL-TABLE-MATRIX.md) per the approved
 * MASTER/10 ops/pcp reconciliation report. Raw string-built SQL (which wrote
 * booleans as integer literals and referenced columns production never had)
 * has been replaced with Drizzle's typed query builder throughout.
 */
import { z } from "zod";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "../_core/trpc";
import { sql, eq, and, or, isNull, desc, type SQL } from "drizzle-orm";
import { getDb } from "../db";
import type { PCPFlagEvaluationContext } from "../../shared/pcp";
import {
  pcpConfig,
  pcpConfigHistory,
  pcpFeatureFlags,
  pcpFlagHistory,
  pcpKillSwitches,
  pcpAnnouncements,
  pcpExperiments,
  pcpExperimentVariants,
  pcpExperimentEvents,
} from "../../drizzle/schema";

function evaluateFlag(flag: any, ctx: PCPFlagEvaluationContext): { enabled: boolean; reason: string } {
  if (flag.expiryDate && new Date(flag.expiryDate) < new Date()) {
    return { enabled: false, reason: "expired" };
  }
  if (flag.effectiveDate && new Date(flag.effectiveDate) > new Date()) {
    return { enabled: false, reason: "not_yet_effective" };
  }
  if (!flag.enabled) {
    return { enabled: false, reason: "disabled" };
  }

  const mode = flag.rolloutMode ?? "global";

  if (mode === "global") return { enabled: true, reason: "enabled_globally" };

  if (mode === "country" || mode === "jurisdiction") {
    if (!flag.jurisdictionCode) return { enabled: true, reason: "enabled_globally" };
    if (ctx.jurisdictionCode === flag.jurisdictionCode) return { enabled: true, reason: "enabled_by_jurisdiction" };
    return { enabled: false, reason: "disabled" };
  }

  if (mode === "county") {
    if (!flag.county) return { enabled: true, reason: "enabled_globally" };
    if (ctx.county === flag.county) return { enabled: true, reason: "enabled_by_county" };
    return { enabled: false, reason: "disabled" };
  }

  if (mode === "role") {
    const audience = flag.targetAudience ? JSON.parse(flag.targetAudience) : [];
    if (audience.includes(ctx.role)) return { enabled: true, reason: "enabled_by_role" };
    return { enabled: false, reason: "disabled" };
  }

  if (mode === "beta") {
    if (ctx.isBeta) return { enabled: true, reason: "enabled_by_beta" };
    return { enabled: false, reason: "disabled" };
  }

  if (mode === "percentage") {
    const hash = ctx.sessionHash ?? ctx.userId ?? "anon";
    const bucket = hash.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 100;
    if (bucket < (flag.rolloutPct ?? 100)) return { enabled: true, reason: "enabled_by_rollout" };
    return { enabled: false, reason: "disabled" };
  }

  return { enabled: flag.enabled, reason: "enabled_globally" };
}

function resolveConfigValue(raw: string, valueType: string): unknown {
  try {
    if (valueType === "boolean") return raw === "true" || raw === "1";
    if (valueType === "number") return Number(raw);
    if (valueType === "json" || valueType === "array") return JSON.parse(raw);
    return raw;
  } catch {
    return raw;
  }
}

// ── Router ────────────────────────────────────────────────────────────────────
export const pcpRouter = router({

  // ── Stage 3: Runtime Bundle (single call to load everything at startup) ──────
  getRuntimeBundle: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      county:           z.string().optional(),
      role:             z.string().optional(),
      isBeta:           z.boolean().optional(),
      sessionHash:      z.string().optional(),
      platform:         z.string().optional(),
      appVersion:       z.string().optional(),
    }))
    .query(async ({ input }) => {
      const now = new Date();
      const empty = { flags: {}, config: {}, killSwitches: {}, announcements: [], bundledAt: now.toISOString(), ttlSeconds: 300 };
      try {
        const db = await getDb();
        if (!db) return empty;

        const ctx: PCPFlagEvaluationContext = {
          jurisdictionCode: input.jurisdictionCode,
          county:           input.county,
          role:             input.role,
          isBeta:           input.isBeta,
          sessionHash:      input.sessionHash,
          platform:         input.platform,
          appVersion:       input.appVersion,
        };

        const flagRows = await db.select().from(pcpFeatureFlags)
          .where(or(eq(pcpFeatureFlags.environment, "production"), eq(pcpFeatureFlags.environment, "all")))
          .orderBy(pcpFeatureFlags.key);
        const flags: Record<string, boolean> = {};
        for (const flag of flagRows) {
          flags[flag.key] = evaluateFlag(flag, ctx).enabled;
        }

        const configRows = await db.select({
          key: pcpConfig.key, scope: pcpConfig.scope, jurisdictionCode: pcpConfig.jurisdictionCode,
          county: pcpConfig.county, valueType: pcpConfig.valueType, value: pcpConfig.value,
        }).from(pcpConfig)
          .orderBy(sql`CASE ${pcpConfig.scope} WHEN 'global' THEN 1 WHEN 'country' THEN 2 WHEN 'county' THEN 3 ELSE 4 END`);
        const config: Record<string, unknown> = {};
        for (const row of configRows) {
          const scopeMatch =
            row.scope === "global" ||
            (row.scope === "country" && row.jurisdictionCode === input.jurisdictionCode) ||
            (row.scope === "county" && row.county === input.county);
          if (scopeMatch) config[row.key] = resolveConfigValue(row.value ?? "", row.valueType);
        }

        const killRows = await db.select({ capability: pcpKillSwitches.capability, isKilled: pcpKillSwitches.isKilled }).from(pcpKillSwitches);
        const killSwitches: Record<string, boolean> = {};
        for (const row of killRows) killSwitches[row.capability] = row.isKilled;

        const announcements = await db.select().from(pcpAnnouncements)
          .where(and(
            eq(pcpAnnouncements.isActive, true),
            or(isNull(pcpAnnouncements.startDate), sql`${pcpAnnouncements.startDate} <= ${now}`),
            or(isNull(pcpAnnouncements.endDate), sql`${pcpAnnouncements.endDate} >= ${now}`),
            or(isNull(pcpAnnouncements.jurisdictionCode), eq(pcpAnnouncements.jurisdictionCode, input.jurisdictionCode)),
          ))
          .orderBy(desc(pcpAnnouncements.startDate)).limit(5);

        return { flags, config, killSwitches, announcements, bundledAt: now.toISOString(), ttlSeconds: 300 };
      } catch (err) {
        console.warn("[PCP] Error in getRuntimeBundle:", (err as Error).message);
        return empty;
      }
    }),

  // ── Stage 1: Feature Flag Management ─────────────────────────────────────────
  listFlags: adminProcedure
    .input(z.object({ enabled: z.boolean().optional(), jurisdictionCode: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions: SQL[] = [];
      if (input.enabled !== undefined) conditions.push(eq(pcpFeatureFlags.enabled, input.enabled));
      if (input.jurisdictionCode) conditions.push(or(isNull(pcpFeatureFlags.jurisdictionCode), eq(pcpFeatureFlags.jurisdictionCode, input.jurisdictionCode))!);
      return db.select().from(pcpFeatureFlags)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(pcpFeatureFlags.key);
    }),

  upsertFlag: adminProcedure
    .input(z.object({
      key:               z.string(),
      displayName:       z.string(),
      description:       z.string().optional(),
      enabled:           z.boolean().default(false),
      rolloutMode:       z.string().default("global"),
      rolloutPct:        z.number().min(0).max(100).default(100),
      targetAudience:    z.array(z.string()).optional(),
      jurisdictionCode:  z.string().optional(),
      county:            z.string().optional(),
      platform:          z.string().optional(),
      minAppVersion:     z.string().optional(),
      maxAppVersion:     z.string().optional(),
      environment:       z.string().default("production"),
      effectiveDate:     z.string().optional(),
      expiryDate:        z.string().optional(),
      dependencies:      z.array(z.string()).optional(),
      owner:             z.string().optional(),
      tags:              z.array(z.string()).optional(),
      reason:            z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const existing = (await db.select({ id: pcpFeatureFlags.id, enabled: pcpFeatureFlags.enabled }).from(pcpFeatureFlags).where(eq(pcpFeatureFlags.key, input.key)))[0];
      const now = new Date();

      const fields = {
        displayName: input.displayName,
        description: input.description,
        enabled: input.enabled,
        rolloutMode: input.rolloutMode,
        rolloutPct: input.rolloutPct,
        targetAudience: input.targetAudience ? JSON.stringify(input.targetAudience) : null,
        jurisdictionCode: input.jurisdictionCode,
        county: input.county,
        platform: input.platform,
        minAppVersion: input.minAppVersion,
        maxAppVersion: input.maxAppVersion,
        environment: input.environment,
        effectiveDate: input.effectiveDate,
        expiryDate: input.expiryDate,
        dependencies: input.dependencies ? JSON.stringify(input.dependencies) : null,
        owner: input.owner,
        tags: input.tags ? JSON.stringify(input.tags) : null,
        updatedAt: now,
      };

      if (existing) {
        await db.update(pcpFeatureFlags).set(fields).where(eq(pcpFeatureFlags.key, input.key));
      } else {
        await db.insert(pcpFeatureFlags).values({ key: input.key, ...fields, createdAt: now });
      }

      await db.insert(pcpFlagHistory).values({
        flagKey: input.key,
        action: existing ? "update" : "create",
        previousVal: existing ? JSON.stringify({ enabled: existing.enabled }) : null,
        newVal: JSON.stringify({ enabled: input.enabled, rolloutMode: input.rolloutMode }),
        changedBy: ctx.user?.id ? String(ctx.user.id) : null,
        reason: input.reason,
      });

      return { success: true };
    }),

  evaluateFlag: publicProcedure
    .input(z.object({
      key:              z.string(),
      jurisdictionCode: z.string().optional(),
      county:           z.string().optional(),
      role:             z.string().optional(),
      isBeta:           z.boolean().optional(),
      sessionHash:      z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return { key: input.key, enabled: true, reason: "default_no_db" };
        const flag = (await db.select().from(pcpFeatureFlags).where(eq(pcpFeatureFlags.key, input.key)))[0];
        if (!flag) return { key: input.key, enabled: true, reason: "default_not_found" };

        const kill = (await db.select({ isKilled: pcpKillSwitches.isKilled }).from(pcpKillSwitches).where(eq(pcpKillSwitches.capability, input.key)))[0];
        if (kill?.isKilled) return { key: input.key, enabled: false, reason: "killed" };

        return { key: input.key, ...evaluateFlag(flag, input) };
      } catch {
        return { key: input.key, enabled: true, reason: "default_fallback" };
      }
    }),

  getFlagHistory: adminProcedure
    .input(z.object({ flagKey: z.string(), limit: z.number().default(20) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(pcpFlagHistory).where(eq(pcpFlagHistory.flagKey, input.flagKey))
        .orderBy(desc(pcpFlagHistory.createdAt)).limit(input.limit);
    }),

  // ── Stage 2: Remote Configuration ────────────────────────────────────────────
  listConfig: adminProcedure
    .input(z.object({ scope: z.string().optional(), jurisdictionCode: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions: SQL[] = [];
      if (input.scope) conditions.push(eq(pcpConfig.scope, input.scope));
      if (input.jurisdictionCode) conditions.push(or(isNull(pcpConfig.jurisdictionCode), eq(pcpConfig.jurisdictionCode, input.jurisdictionCode))!);
      const cols = {
        id: pcpConfig.id, key: pcpConfig.key, scope: pcpConfig.scope, jurisdictionCode: pcpConfig.jurisdictionCode,
        county: pcpConfig.county, valueType: pcpConfig.valueType, description: pcpConfig.description,
        isSecret: pcpConfig.isSecret, version: pcpConfig.version, updatedAt: pcpConfig.updatedAt,
      };
      return db.select(cols).from(pcpConfig)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(pcpConfig.scope, pcpConfig.key);
    }),

  // organisationSlug/featureKey dropped (Class C — no evidence of any reader,
  // don't exist in production pcp_config at all). See MASTER/10.
  upsertConfig: adminProcedure
    .input(z.object({
      key:               z.string(),
      scope:             z.string().default("global"),
      jurisdictionCode:  z.string().optional(),
      county:            z.string().optional(),
      valueType:         z.string().default("string"),
      value:             z.string(),
      description:       z.string().optional(),
      isSecret:          z.boolean().default(false),
      reason:            z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const conditions = [eq(pcpConfig.key, input.key), eq(pcpConfig.scope, input.scope)];
      conditions.push(input.jurisdictionCode ? eq(pcpConfig.jurisdictionCode, input.jurisdictionCode) : isNull(pcpConfig.jurisdictionCode));
      const existing = (await db.select({ id: pcpConfig.id, value: pcpConfig.value, version: pcpConfig.version }).from(pcpConfig).where(and(...conditions)))[0];
      const now = new Date();
      const changedBy = ctx.user?.id ? String(ctx.user.id) : null;

      if (existing) {
        await db.update(pcpConfig).set({
          value: input.value, description: input.description, isSecret: input.isSecret,
          version: (existing.version ?? 1) + 1, updatedAt: now,
        }).where(eq(pcpConfig.id, existing.id));
        await db.insert(pcpConfigHistory).values({
          configKey: input.key, scope: input.scope, previousVal: existing.value, newVal: input.value,
          changedBy, reason: input.reason, createdAt: now.toISOString(),
        });
      } else {
        await db.insert(pcpConfig).values({
          key: input.key, scope: input.scope, jurisdictionCode: input.jurisdictionCode, county: input.county,
          valueType: input.valueType, value: input.value, description: input.description, isSecret: input.isSecret,
          version: 1, createdAt: now, updatedAt: now,
        });
        await db.insert(pcpConfigHistory).values({
          configKey: input.key, scope: input.scope, previousVal: null, newVal: input.value,
          changedBy, reason: input.reason, createdAt: now.toISOString(),
        });
      }
      return { success: true };
    }),

  // ── Stage 5: Kill Switches ────────────────────────────────────────────────────
  listKillSwitches: adminProcedure.query(async () => {
    const capabilities = ["ai", "notifications", "search", "maps", "offline_downloads", "reporting", "analytics", "marketplace", "premium_services", "experiments", "knowledge_base", "emergency_engine", "udre"];
    const db = await getDb();
    if (!db) return capabilities.map(cap => ({ capability: cap, isKilled: false }));
    const rows = await db.select().from(pcpKillSwitches);
    const map = new Map(rows.map((r) => [r.capability, r]));
    return capabilities.map(cap => map.get(cap) ?? { capability: cap, isKilled: false });
  }),

  // autoRestoreAt/jurisdictionCode dropped (Class C — don't exist in
  // production pcp_kill_switches, no confirmed reader). See MASTER/10.
  toggleKillSwitch: adminProcedure
    .input(z.object({
      capability: z.string(),
      kill:       z.boolean(),
      reason:     z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, capability: input.capability, killed: input.kill };
      const changedBy = ctx.user?.id ? String(ctx.user.id) : null;
      const existing = (await db.select({ id: pcpKillSwitches.id }).from(pcpKillSwitches).where(eq(pcpKillSwitches.capability, input.capability)))[0];
      const fields = { isKilled: input.kill, reason: input.reason, killedBy: changedBy, killedAt: input.kill ? new Date() : null };
      if (existing) {
        await db.update(pcpKillSwitches).set(fields).where(eq(pcpKillSwitches.capability, input.capability));
      } else {
        await db.insert(pcpKillSwitches).values({ capability: input.capability, ...fields });
      }
      return { success: true, capability: input.capability, killed: input.kill };
    }),

  // ── Stage 6: Announcements ────────────────────────────────────────────────────
  listAnnouncements: adminProcedure
    .input(z.object({ isActive: z.boolean().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const query = db.select().from(pcpAnnouncements).orderBy(desc(pcpAnnouncements.startDate));
      return input.isActive !== undefined ? query.where(eq(pcpAnnouncements.isActive, input.isActive)) : query;
    }),

  getActiveAnnouncements: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE"), county: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const now = new Date();
      return db.select().from(pcpAnnouncements)
        .where(and(
          eq(pcpAnnouncements.isActive, true),
          or(isNull(pcpAnnouncements.startDate), sql`${pcpAnnouncements.startDate} <= ${now}`),
          or(isNull(pcpAnnouncements.endDate), sql`${pcpAnnouncements.endDate} >= ${now}`),
          or(isNull(pcpAnnouncements.jurisdictionCode), eq(pcpAnnouncements.jurisdictionCode, input.jurisdictionCode)),
        ))
        .orderBy(desc(pcpAnnouncements.startDate));
    }),

  // priority/isDismissible dropped (Class C — no confirmed reader in
  // AdminControlPlane.tsx's render logic). titleEn/titleSw/bodyEn/bodySw/
  // ctaLabel/ctaUrl are the approved Class-B bilingual/CTA expansion; the
  // production-required title/message columns are populated from the English
  // variant so this stays a valid single-language announcement even when no
  // Swahili copy is supplied. type→announcementType, startsAt→startDate,
  // endsAt→endDate, audience→targetAudience are Class-A renames.
  upsertAnnouncement: adminProcedure
    .input(z.object({
      key:               z.string(),
      type:              z.string().default("info"),
      titleEn:           z.string(),
      titleSw:           z.string().optional(),
      bodyEn:            z.string().optional(),
      bodySw:            z.string().optional(),
      ctaLabel:          z.string().optional(),
      ctaUrl:            z.string().optional(),
      jurisdictionCode:  z.string().optional(),
      county:            z.string().optional(),
      audience:          z.string().default("all"),
      startsAt:          z.string(),
      endsAt:            z.string().optional(),
      isActive:          z.boolean().default(true),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const now = new Date();
      const fields = {
        title: input.titleEn,
        message: input.bodyEn ?? "",
        announcementType: input.type,
        titleEn: input.titleEn,
        titleSw: input.titleSw,
        bodyEn: input.bodyEn,
        bodySw: input.bodySw,
        ctaLabel: input.ctaLabel,
        ctaUrl: input.ctaUrl,
        jurisdictionCode: input.jurisdictionCode,
        county: input.county,
        targetAudience: input.audience,
        startDate: new Date(input.startsAt),
        endDate: input.endsAt ? new Date(input.endsAt) : null,
        isActive: input.isActive,
        updatedAt: now,
      };
      const existing = (await db.select({ id: pcpAnnouncements.id }).from(pcpAnnouncements).where(eq(pcpAnnouncements.key, input.key)))[0];
      if (existing) {
        await db.update(pcpAnnouncements).set(fields).where(eq(pcpAnnouncements.key, input.key));
      } else {
        await db.insert(pcpAnnouncements).values({ key: input.key, ...fields, createdAt: now });
      }
      return { success: true };
    }),

  deactivateAnnouncement: adminProcedure
    .input(z.object({ key: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(pcpAnnouncements).set({ isActive: false, updatedAt: new Date() }).where(eq(pcpAnnouncements.key, input.key));
      return { success: true };
    }),

  // ── Stage 7: Experiments ──────────────────────────────────────────────────────
  listExperiments: adminProcedure
    .input(z.object({ status: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const query = db.select().from(pcpExperiments).orderBy(desc(pcpExperiments.createdAt));
      const experiments = await (input.status ? query.where(eq(pcpExperiments.status, input.status)) : query);
      for (const exp of experiments as any[]) {
        exp.variants = await db.select().from(pcpExperimentVariants).where(eq(pcpExperimentVariants.experimentKey, exp.key));
      }
      return experiments;
    }),

  // Variant `name` dropped (Class C — no confirmed reader; admin panel keys
  // variants by variantKey). configJson→config is a Class-A rename.
  upsertExperiment: adminProcedure
    .input(z.object({
      key:               z.string(),
      name:              z.string(),
      description:       z.string().optional(),
      hypothesis:        z.string().optional(),
      status:            z.string().default("draft"),
      type:              z.string().default("ab"),
      rolloutPct:        z.number().default(50),
      jurisdictionCode:  z.string().optional(),
      startsAt:          z.string().optional(),
      endsAt:            z.string().optional(),
      variants:          z.array(z.object({
        variantKey: z.string(),
        weight: z.number().default(50),
        configJson: z.record(z.string(), z.unknown()).optional(),
      })).default([]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const now = new Date();
      const fields = {
        name: input.name, description: input.description, hypothesis: input.hypothesis, status: input.status,
        type: input.type, rolloutPct: input.rolloutPct, jurisdictionCode: input.jurisdictionCode,
        startsAt: input.startsAt ? new Date(input.startsAt) : null, endsAt: input.endsAt ? new Date(input.endsAt) : null,
        updatedAt: now,
      };
      const existing = (await db.select({ id: pcpExperiments.id }).from(pcpExperiments).where(eq(pcpExperiments.key, input.key)))[0];
      if (existing) {
        await db.update(pcpExperiments).set(fields).where(eq(pcpExperiments.key, input.key));
      } else {
        await db.insert(pcpExperiments).values({ key: input.key, ...fields, createdAt: now });
      }

      for (const v of input.variants) {
        const config = v.configJson ? JSON.stringify(v.configJson) : null;
        const existingVariant = (await db.select({ id: pcpExperimentVariants.id }).from(pcpExperimentVariants)
          .where(and(eq(pcpExperimentVariants.experimentKey, input.key), eq(pcpExperimentVariants.variantKey, v.variantKey))))[0];
        if (existingVariant) {
          await db.update(pcpExperimentVariants).set({ weight: v.weight, config }).where(eq(pcpExperimentVariants.id, existingVariant.id));
        } else {
          await db.insert(pcpExperimentVariants).values({ experimentKey: input.key, variantKey: v.variantKey, weight: v.weight, config });
        }
      }
      return { success: true };
    }),

  // `metadata` dropped (Class C — doesn't exist in production
  // pcp_experiment_events, no confirmed reader/caller).
  recordExperimentEvent: publicProcedure
    .input(z.object({
      experimentKey: z.string(),
      variantKey:    z.string(),
      eventType:     z.string(),
      sessionHash:   z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(pcpExperimentEvents).values({
        experimentKey: input.experimentKey, variantKey: input.variantKey,
        eventType: input.eventType, sessionHash: input.sessionHash,
      });
      return { success: true };
    }),

  getExperimentStats: adminProcedure
    .input(z.object({ experimentKey: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const variants = await db.select().from(pcpExperimentVariants).where(eq(pcpExperimentVariants.experimentKey, input.experimentKey));
      const stats: any[] = [];
      for (const v of variants) {
        const impressions = (await db.select({ count: sql<number>`COUNT(*)` }).from(pcpExperimentEvents)
          .where(and(eq(pcpExperimentEvents.experimentKey, input.experimentKey), eq(pcpExperimentEvents.variantKey, v.variantKey), eq(pcpExperimentEvents.eventType, "impression"))))[0];
        const conversions = (await db.select({ count: sql<number>`COUNT(*)` }).from(pcpExperimentEvents)
          .where(and(eq(pcpExperimentEvents.experimentKey, input.experimentKey), eq(pcpExperimentEvents.variantKey, v.variantKey), eq(pcpExperimentEvents.eventType, "conversion"))))[0];
        const impressionCount = Number(impressions?.count ?? 0);
        const conversionCount = Number(conversions?.count ?? 0);
        stats.push({
          variantKey: v.variantKey,
          weight: v.weight,
          impressions: impressionCount,
          conversions: conversionCount,
          conversionRate: impressionCount > 0 ? Math.round((conversionCount / impressionCount) * 100) : 0,
        });
      }
      return stats;
    }),

  // ── Dashboard Stats ───────────────────────────────────────────────────────────
  getDashboardStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    const [totalFlags, enabledFlags, totalConfig, activeAnnouncements, runningExperiments, killedSwitches] = await Promise.all([
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpFeatureFlags),
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpFeatureFlags).where(eq(pcpFeatureFlags.enabled, true)),
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpConfig),
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpAnnouncements).where(eq(pcpAnnouncements.isActive, true)),
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpExperiments).where(eq(pcpExperiments.status, "running")),
      db.select({ count: sql<number>`COUNT(*)` }).from(pcpKillSwitches).where(eq(pcpKillSwitches.isKilled, true)),
    ]);
    return {
      totalFlags: Number(totalFlags[0]?.count ?? 0),
      enabledFlags: Number(enabledFlags[0]?.count ?? 0),
      totalConfig: Number(totalConfig[0]?.count ?? 0),
      activeAnnouncements: Number(activeAnnouncements[0]?.count ?? 0),
      runningExperiments: Number(runningExperiments[0]?.count ?? 0),
      killedSwitches: Number(killedSwitches[0]?.count ?? 0),
    };
  }),
});
