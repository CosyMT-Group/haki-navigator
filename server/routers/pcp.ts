/**
 * Platform Control Plane (PCP) Router
 * Phase 25: Feature Flags, Remote Config, Kill Switches, Announcements, Experiments
 * Operational control only. No business logic.
 */
import { z } from "zod";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "../_core/trpc";
import { sql } from "drizzle-orm";
import { getDb } from "../db";
import type { PCPFlagEvaluationContext, PCPCapability } from "../../shared/pcp";

// ── Helpers ───────────────────────────────────────────────────────────────────
function s(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  return `'${String(v).replace(/'/g, "''")}'`;
}

let pcpTablesInitialized = false;

async function ensurePcpTables(db: any) {
  if (pcpTablesInitialized || !db) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_feature_flags (
        id SERIAL PRIMARY KEY,
        key VARCHAR(255) UNIQUE NOT NULL,
        displayName VARCHAR(255) NOT NULL,
        description TEXT,
        enabled INTEGER DEFAULT 0,
        rolloutMode VARCHAR(50) DEFAULT 'global',
        rolloutPct INTEGER DEFAULT 100,
        targetAudience TEXT,
        jurisdictionCode VARCHAR(50),
        county VARCHAR(100),
        platform VARCHAR(50),
        minAppVersion VARCHAR(50),
        maxAppVersion VARCHAR(50),
        environment VARCHAR(50) DEFAULT 'production',
        effectiveDate TEXT,
        expiryDate TEXT,
        dependencies TEXT,
        owner TEXT,
        tags TEXT,
        createdAt TEXT,
        updatedAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_flag_history (
        id SERIAL PRIMARY KEY,
        flagKey VARCHAR(255) NOT NULL,
        action VARCHAR(50) NOT NULL,
        previousVal TEXT,
        newVal TEXT,
        changedBy TEXT,
        reason TEXT,
        createdAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_config (
        id SERIAL PRIMARY KEY,
        key VARCHAR(255) NOT NULL,
        scope VARCHAR(50) DEFAULT 'global',
        jurisdictionCode VARCHAR(50),
        county VARCHAR(100),
        organisationSlug VARCHAR(255),
        featureKey VARCHAR(255),
        valueType VARCHAR(50) DEFAULT 'string',
        value TEXT,
        description TEXT,
        isSecret INTEGER DEFAULT 0,
        version INTEGER DEFAULT 1,
        createdAt TEXT,
        updatedAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_config_history (
        id SERIAL PRIMARY KEY,
        configKey VARCHAR(255) NOT NULL,
        scope VARCHAR(50) NOT NULL,
        previousVal TEXT,
        newVal TEXT,
        changedBy TEXT,
        reason TEXT,
        createdAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_kill_switches (
        id SERIAL PRIMARY KEY,
        capability VARCHAR(255) UNIQUE NOT NULL,
        isKilled INTEGER DEFAULT 0,
        reason TEXT,
        killedBy TEXT,
        killedAt TEXT,
        autoRestoreAt TEXT,
        jurisdictionCode VARCHAR(50),
        updatedAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_announcements (
        id SERIAL PRIMARY KEY,
        key VARCHAR(255) UNIQUE NOT NULL,
        type VARCHAR(50) DEFAULT 'banner',
        priority INTEGER DEFAULT 0,
        titleEn TEXT NOT NULL,
        titleSw TEXT,
        bodyEn TEXT,
        bodySw TEXT,
        ctaLabel TEXT,
        ctaUrl TEXT,
        isDismissible INTEGER DEFAULT 1,
        jurisdictionCode VARCHAR(50),
        county VARCHAR(100),
        audience TEXT,
        startsAt TEXT,
        endsAt TEXT,
        isActive INTEGER DEFAULT 1,
        createdAt TEXT,
        updatedAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_experiments (
        id SERIAL PRIMARY KEY,
        key VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        hypothesis TEXT,
        status VARCHAR(50) DEFAULT 'draft',
        type VARCHAR(50) DEFAULT 'ab',
        rolloutPct INTEGER DEFAULT 100,
        jurisdictionCode VARCHAR(50),
        startsAt TEXT,
        endsAt TEXT,
        createdAt TEXT,
        updatedAt TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_experiment_variants (
        id SERIAL PRIMARY KEY,
        experimentKey VARCHAR(255) NOT NULL,
        variantKey VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        weight INTEGER DEFAULT 50,
        configJson TEXT
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS pcp_experiment_events (
        id SERIAL PRIMARY KEY,
        experimentKey VARCHAR(255) NOT NULL,
        variantKey VARCHAR(255) NOT NULL,
        eventType VARCHAR(50) NOT NULL,
        sessionHash TEXT,
        metadata TEXT,
        createdAt TEXT
      );
    `));
    pcpTablesInitialized = true;
  } catch (err) {
    console.warn("[PCP] Table setup warning:", (err as Error).message);
  }
}

function evaluateFlag(flag: any, ctx: PCPFlagEvaluationContext): { enabled: boolean; reason: string } {
  // Expired
  if (flag.expiryDate && new Date(flag.expiryDate) < new Date()) {
    return { enabled: false, reason: "expired" };
  }
  // Not yet effective
  if (flag.effectiveDate && new Date(flag.effectiveDate) > new Date()) {
    return { enabled: false, reason: "not_yet_effective" };
  }
  // Globally disabled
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
    // Deterministic hash based on session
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
      const now = new Date().toISOString();
      try {
        const db = await getDb();
        if (!db) {
          return { flags: {}, config: {}, killSwitches: {}, announcements: [], bundledAt: now, ttlSeconds: 300 };
        }
        await ensurePcpTables(db);

        const ctx: PCPFlagEvaluationContext = {
          jurisdictionCode: input.jurisdictionCode,
          county:           input.county,
          role:             input.role,
          isBeta:           input.isBeta,
          sessionHash:      input.sessionHash,
          platform:         input.platform,
          appVersion:       input.appVersion,
        };

        // Flags
        const flagRows = (await db.execute(sql.raw(`SELECT * FROM pcp_feature_flags WHERE environment IN ('production', 'all') ORDER BY key`))).rows ?? [];
        const flags: Record<string, boolean> = {};
        for (const flag of flagRows) {
          const result = evaluateFlag(flag, ctx);
          flags[flag.key as string] = result.enabled;
        }

        // Config (hierarchical resolution: global → country → county)
        const configRows = (await db.execute(sql.raw(`
          SELECT key, scope, jurisdictionCode, county, valueType, value
          FROM pcp_config
          ORDER BY
            CASE scope
              WHEN 'global' THEN 1
              WHEN 'country' THEN 2
              WHEN 'county' THEN 3
              WHEN 'organisation' THEN 4
              WHEN 'feature' THEN 5
              ELSE 6
            END ASC
        `))).rows ?? [];
        const config: Record<string, unknown> = {};
        for (const row of configRows) {
          const scopeMatch =
            row.scope === "global" ||
            (row.scope === "country" && row.jurisdictionCode === input.jurisdictionCode) ||
            (row.scope === "county" && row.county === input.county);
          if (scopeMatch) {
            config[row.key as string] = resolveConfigValue(row.value as string, row.valueType as string);
          }
        }

        // Kill switches
        const killRows = (await db.execute(sql.raw(`SELECT capability, isKilled FROM pcp_kill_switches`))).rows ?? [];
        const killSwitches: Record<string, boolean> = {};
        for (const row of killRows) {
          killSwitches[row.capability as string] = Boolean(row.isKilled);
        }

        // Active announcements
        const announcements = (await db.execute(sql.raw(`
          SELECT * FROM pcp_announcements
          WHERE isActive = 1
            AND (startsAt IS NULL OR startsAt <= ${s(now)})
            AND (endsAt IS NULL OR endsAt >= ${s(now)})
            AND (jurisdictionCode IS NULL OR jurisdictionCode = ${s(input.jurisdictionCode)})
          ORDER BY priority DESC, startsAt ASC
          LIMIT 5
        `))).rows ?? [];

        return {
          flags,
          config,
          killSwitches,
          announcements,
          bundledAt: now,
          ttlSeconds: 300,
        };
      } catch (err) {
        console.warn("[PCP] Error in getRuntimeBundle:", (err as Error).message);
        return {
          flags: {},
          config: {},
          killSwitches: {},
          announcements: [],
          bundledAt: now,
          ttlSeconds: 300,
        };
      }
    }),

  // ── Stage 1: Feature Flag Management ─────────────────────────────────────────
  listFlags: adminProcedure
    .input(z.object({ enabled: z.boolean().optional(), jurisdictionCode: z.string().optional() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];
        await ensurePcpTables(db);
        let sqlStr = `SELECT * FROM pcp_feature_flags WHERE 1=1`;
        if (input.enabled !== undefined) sqlStr += ` AND enabled = ${input.enabled ? 1 : 0}`;
        if (input.jurisdictionCode) sqlStr += ` AND (jurisdictionCode IS NULL OR jurisdictionCode = ${s(input.jurisdictionCode)})`;
        sqlStr += ` ORDER BY key ASC`;
        return (await db.execute(sql.raw(sqlStr))).rows as any[];
      } catch {
        return [];
      }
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
      await ensurePcpTables(db);
      const existing = (await db.execute(sql.raw(`SELECT id, enabled FROM pcp_feature_flags WHERE key = ${s(input.key)}`))).rows[0];
      const now = new Date().toISOString();

      if (existing) {
        await db.execute(sql.raw(`
          UPDATE pcp_feature_flags SET
            displayName = ${s(input.displayName)},
            description = ${s(input.description)},
            enabled = ${input.enabled ? 1 : 0},
            rolloutMode = ${s(input.rolloutMode)},
            rolloutPct = ${input.rolloutPct},
            targetAudience = ${s(input.targetAudience ? JSON.stringify(input.targetAudience) : null)},
            jurisdictionCode = ${s(input.jurisdictionCode)},
            county = ${s(input.county)},
            platform = ${s(input.platform)},
            minAppVersion = ${s(input.minAppVersion)},
            maxAppVersion = ${s(input.maxAppVersion)},
            environment = ${s(input.environment)},
            effectiveDate = ${s(input.effectiveDate)},
            expiryDate = ${s(input.expiryDate)},
            dependencies = ${s(input.dependencies ? JSON.stringify(input.dependencies) : null)},
            owner = ${s(input.owner)},
            tags = ${s(input.tags ? JSON.stringify(input.tags) : null)},
            updatedAt = ${s(now)}
          WHERE key = ${s(input.key)}
        `));
      } else {
        await db.execute(sql.raw(`
          INSERT INTO pcp_feature_flags (key, displayName, description, enabled, rolloutMode, rolloutPct, targetAudience, jurisdictionCode, county, platform, minAppVersion, maxAppVersion, environment, effectiveDate, expiryDate, dependencies, owner, tags, createdAt, updatedAt)
          VALUES (${s(input.key)}, ${s(input.displayName)}, ${s(input.description)}, ${input.enabled ? 1 : 0}, ${s(input.rolloutMode)}, ${input.rolloutPct}, ${s(input.targetAudience ? JSON.stringify(input.targetAudience) : null)}, ${s(input.jurisdictionCode)}, ${s(input.county)}, ${s(input.platform)}, ${s(input.minAppVersion)}, ${s(input.maxAppVersion)}, ${s(input.environment)}, ${s(input.effectiveDate)}, ${s(input.expiryDate)}, ${s(input.dependencies ? JSON.stringify(input.dependencies) : null)}, ${s(input.owner)}, ${s(input.tags ? JSON.stringify(input.tags) : null)}, ${s(now)}, ${s(now)})
        `));
      }

      // Audit
      await db.execute(sql.raw(`
        INSERT INTO pcp_flag_history (flagKey, action, previousVal, newVal, changedBy, reason, createdAt)
        VALUES (${s(input.key)}, ${existing ? "'update'" : "'create'"}, ${s(existing ? JSON.stringify({ enabled: existing.enabled }) : null)}, ${s(JSON.stringify({ enabled: input.enabled, rolloutMode: input.rolloutMode }))}, ${s(ctx.user?.id)}, ${s(input.reason)}, ${s(now)})
      `));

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
        await ensurePcpTables(db);
        const flag = (await db.execute(sql.raw(`SELECT * FROM pcp_feature_flags WHERE key = ${s(input.key)}`))).rows[0];
        if (!flag) return { key: input.key, enabled: true, reason: "default_not_found" };

        // Check kill switch
        let isKilled = false;
        try {
          const killRows = (await db.execute(sql.raw(`SELECT capability, isKilled FROM pcp_kill_switches WHERE capability = ${s(input.key)}`))).rows ?? [];
          if (killRows.length > 0 && (killRows[0].isKilled == 1 || killRows[0].iskilled == 1 || killRows[0].isKilled === true)) {
            isKilled = true;
          }
        } catch {
          // ignore kill switch check error
        }
        if (isKilled) return { key: input.key, enabled: false, reason: "killed" };

        return { key: input.key, ...evaluateFlag(flag, input) };
      } catch {
        return { key: input.key, enabled: true, reason: "default_fallback" };
      }
    }),

  getFlagHistory: adminProcedure
    .input(z.object({ flagKey: z.string(), limit: z.number().default(20) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      return (await db.execute(sql.raw(`SELECT * FROM pcp_flag_history WHERE flagKey = ${s(input.flagKey)} ORDER BY createdAt DESC LIMIT ${input.limit}`))).rows;
    }),

  // ── Stage 2: Remote Configuration ────────────────────────────────────────────
  listConfig: adminProcedure
    .input(z.object({ scope: z.string().optional(), jurisdictionCode: z.string().optional() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];
        await ensurePcpTables(db);
        let sqlStr = `SELECT id, key, scope, jurisdictionCode, county, valueType, description, isSecret, version, updatedAt FROM pcp_config WHERE 1=1`;
        if (input.scope) sqlStr += ` AND scope = ${s(input.scope)}`;
        if (input.jurisdictionCode) sqlStr += ` AND (jurisdictionCode IS NULL OR jurisdictionCode = ${s(input.jurisdictionCode)})`;
        sqlStr += ` ORDER BY scope ASC, key ASC`;
        return (await db.execute(sql.raw(sqlStr))).rows as any[];
      } catch {
        return [];
      }
    }),

  upsertConfig: adminProcedure
    .input(z.object({
      key:               z.string(),
      scope:             z.string().default("global"),
      jurisdictionCode:  z.string().optional(),
      county:            z.string().optional(),
      organisationSlug:  z.string().optional(),
      featureKey:        z.string().optional(),
      valueType:         z.string().default("string"),
      value:             z.string(),
      description:       z.string().optional(),
      isSecret:          z.boolean().default(false),
      reason:            z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false };
        await ensurePcpTables(db);
        const existing = (await db.execute(sql.raw(`SELECT id, value, version FROM pcp_config WHERE key = ${s(input.key)} AND scope = ${s(input.scope)} AND (jurisdictionCode IS NULL OR jurisdictionCode = ${s(input.jurisdictionCode)})`))).rows[0];
        const now = new Date().toISOString();

        if (existing) {
          await db.execute(sql.raw(`
            UPDATE pcp_config SET value = ${s(input.value)}, description = ${s(input.description)}, isSecret = ${input.isSecret ? 1 : 0}, version = ${(existing.version as number) + 1}, updatedAt = ${s(now)}
            WHERE id = ${existing.id}
          `));
          await db.execute(sql.raw(`INSERT INTO pcp_config_history (configKey, scope, previousVal, newVal, changedBy, reason, createdAt) VALUES (${s(input.key)}, ${s(input.scope)}, ${s(existing.value)}, ${s(input.value)}, ${s(ctx.user?.id)}, ${s(input.reason)}, ${s(now)})`));
        } else {
          await db.execute(sql.raw(`
            INSERT INTO pcp_config (key, scope, jurisdictionCode, county, organisationSlug, featureKey, valueType, value, description, isSecret, version, createdAt, updatedAt)
            VALUES (${s(input.key)}, ${s(input.scope)}, ${s(input.jurisdictionCode)}, ${s(input.county)}, ${s(input.organisationSlug)}, ${s(input.featureKey)}, ${s(input.valueType)}, ${s(input.value)}, ${s(input.description)}, ${input.isSecret ? 1 : 0}, 1, ${s(now)}, ${s(now)})
          `));
          await db.execute(sql.raw(`INSERT INTO pcp_config_history (configKey, scope, previousVal, newVal, changedBy, reason, createdAt) VALUES (${s(input.key)}, ${s(input.scope)}, NULL, ${s(input.value)}, ${s(ctx.user?.id)}, ${s(input.reason)}, ${s(now)})`));
        }
        return { success: true };
      } catch {
        return { success: false };
      }
    }),

  // ── Stage 5: Kill Switches ────────────────────────────────────────────────────
  listKillSwitches: adminProcedure.query(async () => {
    const capabilities = ["ai", "notifications", "search", "maps", "offline_downloads", "reporting", "analytics", "marketplace", "premium_services", "experiments", "knowledge_base", "emergency_engine", "udre"];
    try {
      const db = await getDb();
      if (!db) return capabilities.map(cap => ({ capability: cap, isKilled: false }));
      await ensurePcpTables(db);
      const rows = (await db.execute(sql.raw(`SELECT * FROM pcp_kill_switches`))).rows ?? [];
      const map = new Map(rows.map((r: any) => [r.capability, r]));
      return capabilities.map(cap => map.get(cap) ?? { capability: cap, isKilled: false });
    } catch {
      return capabilities.map(cap => ({ capability: cap, isKilled: false }));
    }
  }),

  toggleKillSwitch: adminProcedure
    .input(z.object({
      capability:        z.string(),
      kill:              z.boolean(),
      reason:            z.string().optional(),
      autoRestoreAt:     z.string().optional(),
      jurisdictionCode:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false, capability: input.capability, killed: input.kill };
        await ensurePcpTables(db);
        const now = new Date().toISOString();
        const existing = (await db.execute(sql.raw(`SELECT id FROM pcp_kill_switches WHERE capability = ${s(input.capability)}`))).rows[0];
        if (existing) {
          await db.execute(sql.raw(`
            UPDATE pcp_kill_switches SET isKilled = ${input.kill ? 1 : 0}, reason = ${s(input.reason)}, killedBy = ${s(ctx.user?.id)}, killedAt = ${input.kill ? s(now) : "NULL"}, autoRestoreAt = ${s(input.autoRestoreAt)}, jurisdictionCode = ${s(input.jurisdictionCode)}, updatedAt = ${s(now)}
            WHERE capability = ${s(input.capability)}
          `));
        } else {
          await db.execute(sql.raw(`
            INSERT INTO pcp_kill_switches (capability, isKilled, reason, killedBy, killedAt, autoRestoreAt, jurisdictionCode, updatedAt)
            VALUES (${s(input.capability)}, ${input.kill ? 1 : 0}, ${s(input.reason)}, ${s(ctx.user?.id)}, ${input.kill ? s(now) : "NULL"}, ${s(input.autoRestoreAt)}, ${s(input.jurisdictionCode)}, ${s(now)})
          `));
        }
        return { success: true, capability: input.capability, killed: input.kill };
      } catch {
        return { success: false, capability: input.capability, killed: input.kill };
      }
    }),

  // ── Stage 6: Announcements ────────────────────────────────────────────────────
  listAnnouncements: adminProcedure
    .input(z.object({ isActive: z.boolean().optional() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];
        await ensurePcpTables(db);
        let sqlStr = `SELECT * FROM pcp_announcements WHERE 1=1`;
        if (input.isActive !== undefined) sqlStr += ` AND isActive = ${input.isActive ? 1 : 0}`;
        sqlStr += ` ORDER BY priority DESC, startsAt DESC`;
        return (await db.execute(sql.raw(sqlStr))).rows as any[];
      } catch {
        return [];
      }
    }),

  getActiveAnnouncements: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE"), county: z.string().optional() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];
        await ensurePcpTables(db);
        const now = new Date().toISOString();
        return (await db.execute(sql.raw(`
          SELECT * FROM pcp_announcements
          WHERE isActive = 1
            AND (startsAt IS NULL OR startsAt <= ${s(now)})
            AND (endsAt IS NULL OR endsAt >= ${s(now)})
            AND (jurisdictionCode IS NULL OR jurisdictionCode = ${s(input.jurisdictionCode)})
          ORDER BY priority DESC, startsAt ASC
        `))).rows ?? [];
      } catch {
        return [];
      }
    }),

  upsertAnnouncement: adminProcedure
    .input(z.object({
      key:               z.string(),
      type:              z.string().default("info"),
      priority:          z.number().default(50),
      titleEn:           z.string(),
      titleSw:           z.string().optional(),
      bodyEn:            z.string().optional(),
      bodySw:            z.string().optional(),
      ctaLabel:          z.string().optional(),
      ctaUrl:            z.string().optional(),
      isDismissible:     z.boolean().default(true),
      jurisdictionCode:  z.string().optional(),
      county:            z.string().optional(),
      audience:          z.array(z.string()).optional(),
      startsAt:          z.string(),
      endsAt:            z.string().optional(),
      isActive:          z.boolean().default(true),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const now = new Date().toISOString();
      const existing = (await db.execute(sql.raw(`SELECT id FROM pcp_announcements WHERE key = ${s(input.key)}`))).rows[0];
      if (existing) {
        await db.execute(sql.raw(`
          UPDATE pcp_announcements SET type=${s(input.type)}, priority=${input.priority}, titleEn=${s(input.titleEn)}, titleSw=${s(input.titleSw)}, bodyEn=${s(input.bodyEn)}, bodySw=${s(input.bodySw)}, ctaLabel=${s(input.ctaLabel)}, ctaUrl=${s(input.ctaUrl)}, isDismissible=${input.isDismissible ? 1 : 0}, jurisdictionCode=${s(input.jurisdictionCode)}, county=${s(input.county)}, audience=${s(input.audience ? JSON.stringify(input.audience) : null)}, startsAt=${s(input.startsAt)}, endsAt=${s(input.endsAt)}, isActive=${input.isActive ? 1 : 0}, updatedAt=${s(now)}
          WHERE key = ${s(input.key)}
        `));
      } else {
        await db.execute(sql.raw(`
          INSERT INTO pcp_announcements (key, type, priority, titleEn, titleSw, bodyEn, bodySw, ctaLabel, ctaUrl, isDismissible, jurisdictionCode, county, audience, startsAt, endsAt, isActive, createdAt, updatedAt)
          VALUES (${s(input.key)}, ${s(input.type)}, ${input.priority}, ${s(input.titleEn)}, ${s(input.titleSw)}, ${s(input.bodyEn)}, ${s(input.bodySw)}, ${s(input.ctaLabel)}, ${s(input.ctaUrl)}, ${input.isDismissible ? 1 : 0}, ${s(input.jurisdictionCode)}, ${s(input.county)}, ${s(input.audience ? JSON.stringify(input.audience) : null)}, ${s(input.startsAt)}, ${s(input.endsAt)}, ${input.isActive ? 1 : 0}, ${s(now)}, ${s(now)})
        `));
      }
      return { success: true };
    }),

  deactivateAnnouncement: adminProcedure
    .input(z.object({ key: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(`UPDATE pcp_announcements SET isActive = 0, updatedAt = ${s(new Date().toISOString())} WHERE key = ${s(input.key)}`));
      return { success: true };
    }),

  // ── Stage 7: Experiments ──────────────────────────────────────────────────────
  listExperiments: adminProcedure
    .input(z.object({ status: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      let sqlStr = `SELECT * FROM pcp_experiments WHERE 1=1`;
      if (input.status) sqlStr += ` AND status = ${s(input.status)}`;
      sqlStr += ` ORDER BY createdAt DESC`;
      const experiments = await (await db.execute(sql.raw(sqlStr))).rows as any[];
      for (const exp of experiments) {
        (exp as any).variants = (await db.execute(sql.raw(`SELECT * FROM pcp_experiment_variants WHERE experimentKey = ${s(exp.key)}`))).rows;
      }
      return experiments;
    }),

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
        name: z.string(),
        weight: z.number().default(50),
        configJson: z.record(z.string(), z.unknown()).optional(),
      })).default([]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const now = new Date().toISOString();
      const existing = (await db.execute(sql.raw(`SELECT id FROM pcp_experiments WHERE key = ${s(input.key)}`))).rows[0];
      if (existing) {
        await db.execute(sql.raw(`UPDATE pcp_experiments SET name=${s(input.name)}, description=${s(input.description)}, hypothesis=${s(input.hypothesis)}, status=${s(input.status)}, type=${s(input.type)}, rolloutPct=${input.rolloutPct}, jurisdictionCode=${s(input.jurisdictionCode)}, startsAt=${s(input.startsAt)}, endsAt=${s(input.endsAt)}, updatedAt=${s(now)} WHERE key=${s(input.key)}`));
      } else {
        await db.execute(sql.raw(`INSERT INTO pcp_experiments (key, name, description, hypothesis, status, type, rolloutPct, jurisdictionCode, startsAt, endsAt, createdAt, updatedAt) VALUES (${s(input.key)}, ${s(input.name)}, ${s(input.description)}, ${s(input.hypothesis)}, ${s(input.status)}, ${s(input.type)}, ${input.rolloutPct}, ${s(input.jurisdictionCode)}, ${s(input.startsAt)}, ${s(input.endsAt)}, ${s(now)}, ${s(now)})`));
      }
      // Upsert variants
      for (const v of input.variants) {
        const ev = (await db.execute(sql.raw(`SELECT id FROM pcp_experiment_variants WHERE experimentKey=${s(input.key)} AND variantKey=${s(v.variantKey)}`))).rows[0];
        if (ev) {
          await db.execute(sql.raw(`UPDATE pcp_experiment_variants SET name=${s(v.name)}, weight=${v.weight}, configJson=${s(v.configJson ? JSON.stringify(v.configJson) : null)} WHERE id=${ev.id}`));
        } else {
          await db.execute(sql.raw(`INSERT INTO pcp_experiment_variants (experimentKey, variantKey, name, weight, configJson) VALUES (${s(input.key)}, ${s(v.variantKey)}, ${s(v.name)}, ${v.weight}, ${s(v.configJson ? JSON.stringify(v.configJson) : null)})`));
        }
      }
      return { success: true };
    }),

  recordExperimentEvent: publicProcedure
    .input(z.object({
      experimentKey: z.string(),
      variantKey:    z.string(),
      eventType:     z.string(),
      sessionHash:   z.string().optional(),
      metadata:      z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(`
        INSERT INTO pcp_experiment_events (experimentKey, variantKey, eventType, sessionHash, metadata, createdAt)
        VALUES (${s(input.experimentKey)}, ${s(input.variantKey)}, ${s(input.eventType)}, ${s(input.sessionHash)}, ${s(input.metadata ? JSON.stringify(input.metadata) : null)}, ${s(new Date().toISOString())})
      `));
      return { success: true };
    }),

  getExperimentStats: adminProcedure
    .input(z.object({ experimentKey: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const variants = (await db.execute(sql.raw(`SELECT * FROM pcp_experiment_variants WHERE experimentKey = ${s(input.experimentKey)}`))).rows;
      const stats: any[] = [];
      for (const v of variants) {
        const impressions = (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_experiment_events WHERE experimentKey=${s(input.experimentKey)} AND variantKey=${s(v.variantKey)} AND eventType='impression'`))).rows[0];
        const conversions = (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_experiment_events WHERE experimentKey=${s(input.experimentKey)} AND variantKey=${s(v.variantKey)} AND eventType='conversion'`))).rows[0];
        stats.push({
          variantKey: v.variantKey,
          name: v.name,
          weight: v.weight,
          impressions: (impressions as any)?.count ?? 0,
          conversions: (conversions as any)?.count ?? 0,
          conversionRate: (impressions as any)?.count > 0
            ? Math.round(((conversions as any)?.count / (impressions as any)?.count) * 100)
            : 0,
        });
      }
      return stats;
    }),

  // ── Dashboard Stats ───────────────────────────────────────────────────────────
  getDashboardStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return {} as any;
    const [totalFlags, enabledFlags, totalConfig, activeAnnouncements, runningExperiments, killedSwitches] = await Promise.all([
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_feature_flags`))).rows[0],
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_feature_flags WHERE enabled = 1`))).rows[0],
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_config`))).rows[0],
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_announcements WHERE isActive = 1`))).rows[0],
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_experiments WHERE status = 'running'`))).rows[0],
      (await db.execute(sql.raw(`SELECT COUNT(*) as count FROM pcp_kill_switches WHERE isKilled = 1`))).rows[0],
    ]);
    return {
      totalFlags:          (totalFlags as any)?.count ?? 0,
      enabledFlags:        (enabledFlags as any)?.count ?? 0,
      totalConfig:         (totalConfig as any)?.count ?? 0,
      activeAnnouncements: (activeAnnouncements as any)?.count ?? 0,
      runningExperiments:  (runningExperiments as any)?.count ?? 0,
      killedSwitches:      (killedSwitches as any)?.count ?? 0,
    };
  }),
});
