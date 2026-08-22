/**
 * Universal Decision & Rules Engine (UDRE) — tRPC Router
 * Phase 24: Haki Navigator
 *
 * DESIGN PRINCIPLE:
 * - Rules determine outcomes. AI explains them.
 * - Application code contains ZERO business logic.
 * - All decisions originate from reusable, declarative, versioned rules.
 *
 * Deferred Work Audit remediation, Phase 2: this router was built against a
 * SQLite/libSQL-style driver API ((db as any).get/.all/.run, "?"
 * placeholders, db.query?.udreDecisions?.findFirst?.()) that does not exist
 * on this app's real Postgres client (drizzle-orm/node-postgres) -- every
 * call silently no-opped instead of throwing (optional chaining swallowed
 * the missing methods), and none of the 11 tables it targeted ever
 * existed either. The tables are now provisioned (migration 0046) and
 * every procedure below uses Drizzle's query builder exclusively. Every
 * mutation that authors rules/decisions is now admin-gated, matching the
 * pattern established for governance.ts in Phase 1.
 */

import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  ckmWorkflows,
  ckmLifeEvents,
  ckmKnowledgeArticles,
  taxonomyCategories,
  udreDecisions,
  udreRules,
  udreConditionGroups,
  udreConditions,
  udreActions,
  udreExecutions,
  udreEmergencyRules,
  udreJourneyPlans,
  udreJourneySteps,
  udreInputs,
  udreConflictLog,
} from "../../drizzle/schema";
import { eq, and, like, or, asc, desc, inArray, gt, count, avg, sql } from "drizzle-orm";
import type {
  UDREExecutionContext,
  UDREDecisionOutput,
  UDRERuleResult,
  UDREConditionResult,
  UDREActionResult,
  UDREActionType,
  UDREConditionOperator,
} from "../../shared/udre";

// ── Zod Schemas ───────────────────────────────────────────────────────────────

const ExecutionContextSchema = z.object({
  citizenProfile: z.object({
    age: z.number().optional(),
    county: z.string().optional(),
    country: z.string().optional(),
    language: z.string().optional(),
    disability: z.boolean().optional(),
    disabilityType: z.string().optional(),
    personaType: z.enum(["citizen", "business", "ngo", "government", "visitor"]).optional(),
    documents: z.array(z.string()).optional(),
    businessType: z.string().optional(),
    healthStatus: z.string().optional(),
  }).optional(),
  location: z.object({
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    county: z.string().optional(),
    subCounty: z.string().optional(),
    ward: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  journeyState: z.object({
    currentWorkflowSlug: z.string().optional(),
    previousWorkflowSlug: z.string().optional(),
    completedActions: z.array(z.string()).optional(),
    pendingActions: z.array(z.string()).optional(),
    appointments: z.array(z.string()).optional(),
    blockedStepSlug: z.string().optional(),
    journeyPlanSlug: z.string().optional(),
  }).optional(),
  operationalContext: z.object({
    entityType: z.string().optional(),
    entityId: z.number().optional(),
    operationalStatus: z.string().optional(),
    estimatedWaitMinutes: z.number().optional(),
    availabilityScore: z.number().optional(),
  }).optional(),
  deviceContext: z.object({
    deviceType: z.enum(["mobile", "desktop", "tablet", "feature_phone"]).optional(),
    networkType: z.enum(["online", "offline", "low_bandwidth"]).optional(),
    offlinePacksAvailable: z.array(z.string()).optional(),
    language: z.string().optional(),
  }).optional(),
  emergencyContext: z.object({
    emergencyType: z.string().optional(),
    severity: z.enum(["critical", "high", "medium", "low"]).optional(),
    location: z.object({ latitude: z.number(), longitude: z.number() }).optional(),
  }).optional(),
  additionalInputs: z.record(z.string(), z.unknown()).optional(),
});

// ── Condition Evaluator ───────────────────────────────────────────────────────

function resolveInputValue(
  inputSlug: string,
  valueType: string,
  context: UDREExecutionContext
): unknown {
  if (valueType !== "input_ref" && valueType !== "literal") return undefined;

  // Map input slugs to context paths
  const pathMap: Record<string, (ctx: UDREExecutionContext) => unknown> = {
    "citizen.age":              (c) => c.citizenProfile?.age,
    "citizen.county":           (c) => c.citizenProfile?.county,
    "citizen.country":          (c) => c.citizenProfile?.country,
    "citizen.language":         (c) => c.citizenProfile?.language,
    "citizen.disability":       (c) => c.citizenProfile?.disability,
    "citizen.persona_type":     (c) => c.citizenProfile?.personaType,
    "citizen.documents":        (c) => c.citizenProfile?.documents,
    "citizen.business_type":    (c) => c.citizenProfile?.businessType,
    "citizen.health_status":    (c) => c.citizenProfile?.healthStatus,
    "location.county":          (c) => c.location?.county ?? c.citizenProfile?.county,
    "location.country":         (c) => c.location?.country ?? c.citizenProfile?.country,
    "journey.current_workflow": (c) => c.journeyState?.currentWorkflowSlug,
    "journey.completed_actions":(c) => c.journeyState?.completedActions,
    "journey.blocked_step":     (c) => c.journeyState?.blockedStepSlug,
    "ops.status":               (c) => c.operationalContext?.operationalStatus,
    "ops.wait_minutes":         (c) => c.operationalContext?.estimatedWaitMinutes,
    "ops.availability":         (c) => c.operationalContext?.availabilityScore,
    "device.type":              (c) => c.deviceContext?.deviceType,
    "device.network":           (c) => c.deviceContext?.networkType,
    "device.offline_packs":     (c) => c.deviceContext?.offlinePacksAvailable,
    "emergency.type":           (c) => c.emergencyContext?.emergencyType,
    "emergency.severity":       (c) => c.emergencyContext?.severity,
  };

  const resolver = pathMap[inputSlug];
  if (resolver) return resolver(context);

  // Try additionalInputs fallback
  return context.additionalInputs?.[inputSlug];
}

function evaluateCondition(
  operator: UDREConditionOperator,
  actualValue: unknown,
  expectedValue: unknown
): boolean {
  switch (operator) {
    case "eq":          return actualValue === expectedValue;
    case "neq":         return actualValue !== expectedValue;
    case "gt":          return Number(actualValue) > Number(expectedValue);
    case "gte":         return Number(actualValue) >= Number(expectedValue);
    case "lt":          return Number(actualValue) < Number(expectedValue);
    case "lte":         return Number(actualValue) <= Number(expectedValue);
    case "is_null":     return actualValue == null;
    case "is_not_null": return actualValue != null;
    case "in":          return Array.isArray(expectedValue) && expectedValue.includes(actualValue);
    case "not_in":      return Array.isArray(expectedValue) && !expectedValue.includes(actualValue);
    case "contains":
      if (Array.isArray(actualValue)) return actualValue.includes(expectedValue);
      return String(actualValue).includes(String(expectedValue));
    case "starts_with": return String(actualValue).startsWith(String(expectedValue));
    case "ends_with":   return String(actualValue).endsWith(String(expectedValue));
    case "between": {
      const [min, max] = expectedValue as [number, number];
      const n = Number(actualValue);
      return n >= min && n <= max;
    }
    case "date_before": return new Date(String(actualValue)) < new Date(String(expectedValue));
    case "date_after":  return new Date(String(actualValue)) > new Date(String(expectedValue));
    case "date_between": {
      const [start, end] = expectedValue as [string, string];
      const d = new Date(String(actualValue));
      return d >= new Date(start) && d <= new Date(end);
    }
    case "matches_regex": return new RegExp(String(expectedValue)).test(String(actualValue));
    case "ops_status_is": return String(actualValue) === String(expectedValue);
    case "confidence_gte": return Number(actualValue) >= Number(expectedValue);
    case "geofence":
    case "graph_has_edge":
      // These require external lookups — return true (permissive) in offline mode
      return true;
    default:
      return false;
  }
}

function evaluateConditionGroup(
  group: { logicalOperator: string; conditions: any[]; childGroups: any[] },
  context: UDREExecutionContext
): { result: boolean; conditionResults: UDREConditionResult[] } {
  const conditionResults: UDREConditionResult[] = [];

  const condResults = group.conditions.map((cond: any) => {
    const actualValue = resolveInputValue(cond.inputSlug, cond.valueType, context);
    let expectedValue: unknown;
    try { expectedValue = JSON.parse(cond.value); } catch { expectedValue = cond.value; }

    const result = evaluateCondition(cond.operator as UDREConditionOperator, actualValue, expectedValue);
    const cr: UDREConditionResult = {
      conditionId: cond.id,
      inputSlug: cond.inputSlug,
      operator: cond.operator as UDREConditionOperator,
      expectedValue,
      actualValue,
      result,
      explanation: cond.explanation,
    };
    conditionResults.push(cr);
    return result;
  });

  const childResults = group.childGroups.map((child: any) => {
    const { result, conditionResults: childCRs } = evaluateConditionGroup(child, context);
    conditionResults.push(...childCRs);
    return result;
  });

  const allResults = [...condResults, ...childResults];

  let groupResult: boolean;
  if (group.logicalOperator === "AND") {
    groupResult = allResults.length === 0 || allResults.every(Boolean);
  } else if (group.logicalOperator === "OR") {
    groupResult = allResults.some(Boolean);
  } else if (group.logicalOperator === "NOT") {
    groupResult = allResults.length > 0 && !allResults[0];
  } else {
    groupResult = allResults.every(Boolean);
  }

  return { result: groupResult, conditionResults };
}

// ── Action Dispatcher ─────────────────────────────────────────────────────────

async function dispatchAction(
  actionType: UDREActionType,
  parameters: Record<string, unknown>,
  context: UDREExecutionContext,
  outputContext: Record<string, unknown>
): Promise<UDREActionResult> {
  try {
    switch (actionType) {
      case "return_eligibility":
        return { actionType, parameters, result: { eligible: parameters.eligible, reason: parameters.reason }, success: true };

      case "select_workflow":
        return { actionType, parameters, result: { workflowSlug: parameters.workflowSlug }, success: true };

      case "calculate_fee": {
        const base = Number(parameters.baseFee ?? 0);
        const waiver = context.citizenProfile?.disability ? Number(parameters.disabilityWaiver ?? 0) : 0;
        return { actionType, parameters, result: { fee: base - waiver, currency: parameters.currency ?? "KES" }, success: true };
      }

      case "estimate_timeline": {
        const days = Number(parameters.officialDays ?? 0);
        const county = context.citizenProfile?.county ?? context.location?.county;
        const multiplier = county === "Nairobi" ? 1.0 : 1.3; // Rural adjustment
        return { actionType, parameters, result: { estimatedDays: Math.ceil(days * multiplier), officialDays: days }, success: true };
      }

      case "request_document":
        return { actionType, parameters, result: { requiredDocuments: parameters.documents }, success: true };

      case "recommend_office":
        return { actionType, parameters, result: { officeType: parameters.officeType, nearestFirst: true }, success: true };

      case "escalate_emergency":
        return { actionType, parameters, result: { escalated: true, contacts: parameters.contacts, priority: parameters.priority ?? 1 }, success: true };

      case "send_notification":
        return { actionType, parameters, result: { notificationQueued: true, channel: parameters.channel ?? "in_app" }, success: true };

      case "set_reminder":
        return { actionType, parameters, result: { reminderSet: true, daysBeforeDeadline: parameters.days ?? 3 }, success: true };

      case "create_case":
        return { actionType, parameters, result: { caseCreated: true, caseType: parameters.caseType }, success: true };

      case "recommend_article":
        return { actionType, parameters, result: { articleSlug: parameters.articleSlug, reason: parameters.reason }, success: true };

      case "recommend_offline_pack":
        return { actionType, parameters, result: { packSlug: parameters.packSlug }, success: true };

      case "trigger_decision":
        // Nested decision — return the slug for the caller to evaluate
        return { actionType, parameters, result: { triggerDecisionSlug: parameters.decisionSlug }, success: true };

      case "set_variable":
        outputContext[String(parameters.variableName)] = parameters.value;
        return { actionType, parameters, result: { set: true }, success: true };

      case "record_analytics":
        return { actionType, parameters, result: { recorded: true }, success: true };

      case "explain_with_ai":
        return { actionType, parameters, result: { aiExplanationRequested: true }, success: true };

      default:
        return { actionType, parameters, result: null, success: true };
    }
  } catch (err: any) {
    return { actionType, parameters, result: null, success: false, error: err.message };
  }
}

// ── Core Execution Engine ─────────────────────────────────────────────────────

async function executeDecision(
  decisionSlug: string,
  context: UDREExecutionContext,
  jurisdictionCode: string = "KE",
  offlineMode: boolean = false
): Promise<UDREDecisionOutput> {
  const startTime = Date.now();
  const db = await getDb();

  const notFound = (): UDREDecisionOutput => ({
    decisionSlug,
    decisionName: decisionSlug,
    category: "routing",
    rulesEvaluated: [],
    actionsTriggered: [],
    outputSummary: { error: "Decision not found", decisionSlug },
    explanation: `The decision "${decisionSlug}" could not be found. Please contact support.`,
    alternativePaths: [],
    confidenceScore: 0,
    executionTimeMs: Date.now() - startTime,
    fromCache: false,
    offlineExecution: offlineMode,
  });

  if (!db) return notFound();

  // 1. Load decision
  const [decision] = await db.select().from(udreDecisions)
    .where(and(eq(udreDecisions.slug, decisionSlug), eq(udreDecisions.isActive, true)))
    .limit(1);
  if (!decision) return notFound();

  // 2. Load rules ordered by priority, plus every condition group/condition/
  // action across all of them in three batched queries (not N+1).
  const rules = await db.select().from(udreRules)
    .where(and(eq(udreRules.decisionId, decision.id), eq(udreRules.isActive, true)))
    .orderBy(asc(udreRules.priority));
  const ruleIds = rules.map(r => r.id);

  const [allGroups, allConditions, allActions] = ruleIds.length === 0 ? [[], [], []] : await Promise.all([
    db.select().from(udreConditionGroups).where(and(inArray(udreConditionGroups.ruleId, ruleIds), eq(udreConditionGroups.isActive, true))),
    db.select({
      id: udreConditions.id, groupId: udreConditions.groupId, inputSlug: udreConditions.inputSlug,
      operator: udreConditions.operator, value: udreConditions.value, valueType: udreConditions.valueType,
      explanation: udreConditions.explanation,
    }).from(udreConditions)
      .innerJoin(udreConditionGroups, eq(udreConditions.groupId, udreConditionGroups.id))
      .where(and(inArray(udreConditionGroups.ruleId, ruleIds), eq(udreConditions.isActive, true))),
    db.select().from(udreActions).where(and(inArray(udreActions.ruleId, ruleIds), eq(udreActions.isActive, true))).orderBy(asc(udreActions.actionOrder)),
  ]);

  const ruleResults: UDRERuleResult[] = [];
  const allActionsTriggered: UDREActionResult[] = [];
  const outputContext: Record<string, unknown> = {};

  // 3. Evaluate each rule
  for (const rule of rules) {
    const conditionGroups = allGroups.filter(g => g.ruleId === rule.id);
    const conditions = allConditions.filter(c => conditionGroups.some(g => g.id === c.groupId));
    const actions = allActions.filter(a => a.ruleId === rule.id);

    // Check exception conditions
    if (rule.exceptionConditions && (rule.exceptionConditions as any).conditions) {
      const exc = rule.exceptionConditions as any;
      const { result: skip } = evaluateConditionGroup(
        { logicalOperator: "AND", conditions: exc.conditions, childGroups: [] },
        context
      );
      if (skip) {
        ruleResults.push({
          ruleSlug: rule.slug,
          ruleName: rule.name,
          matched: false,
          conditionResults: [],
          actionsTriggered: [],
          reason: "Skipped due to exception condition",
          confidenceScore: 0,
        });
        continue;
      }
    }

    // Build condition group tree
    const rootGroups = conditionGroups.filter((g) => !g.parentGroupId);
    let ruleMatched = true;
    const ruleConditionResults: UDREConditionResult[] = [];

    if (rootGroups.length === 0 && conditions.length === 0) {
      // No conditions = always matches (default/fallback rule)
      ruleMatched = true;
    } else if (rootGroups.length === 0 && conditions.length > 0) {
      // Flat conditions with AND logic
      const { result, conditionResults } = evaluateConditionGroup(
        { logicalOperator: "AND", conditions, childGroups: [] },
        context
      );
      ruleMatched = result;
      ruleConditionResults.push(...conditionResults);
    } else {
      // Grouped conditions
      for (const group of rootGroups) {
        const groupConditions = conditions.filter((c) => c.groupId === group.id);
        const childGroups = conditionGroups
          .filter((g) => g.parentGroupId === group.id)
          .map((child) => ({
            ...child,
            conditions: conditions.filter((c) => c.groupId === child.id),
            childGroups: [] as any[],
          }));

        const { result, conditionResults } = evaluateConditionGroup(
          { logicalOperator: group.logicalOperator, conditions: groupConditions, childGroups },
          context
        );
        ruleMatched = ruleMatched && result;
        ruleConditionResults.push(...conditionResults);
      }
    }

    const ruleActionResults: UDREActionResult[] = [];

    if (ruleMatched) {
      // Dispatch actions
      for (const action of actions) {
        const params = (action.parameters as Record<string, unknown>) ?? {};

        const actionResult = await dispatchAction(
          action.actionType as UDREActionType,
          params,
          context,
          outputContext
        );
        ruleActionResults.push(actionResult);
        allActionsTriggered.push(actionResult);

        if (action.outputVariable) {
          outputContext[action.outputVariable] = actionResult.result;
        }
      }
    }

    ruleResults.push({
      ruleSlug: rule.slug,
      ruleName: rule.name,
      matched: ruleMatched,
      conditionResults: ruleConditionResults,
      actionsTriggered: ruleActionResults,
      reason: ruleMatched
        ? rule.explanation ?? `Rule "${rule.name}" conditions were satisfied.`
        : `Rule "${rule.name}" conditions were not satisfied.`,
      confidenceScore: ruleMatched ? 85 : 0,
    });
  }

  // 4. Build output summary
  const outputSummary: Record<string, unknown> = { ...outputContext };
  for (const action of allActionsTriggered) {
    if (action.success && action.result) {
      Object.assign(outputSummary, action.result as object);
    }
  }

  // 5. Build explanation
  const matchedRules = ruleResults.filter(r => r.matched);
  const explanation = matchedRules.length > 0
    ? matchedRules.map(r => r.reason).join(" ")
    : `No rules matched for decision "${decision.name}". Please try again or contact support.`;

  // 6. Build alternative paths
  const alternativePaths = ruleResults
    .filter(r => !r.matched && r.conditionResults.some(c => !c.result))
    .slice(0, 3)
    .map(r => ({
      description: `If ${r.conditionResults.filter(c => !c.result).map(c => c.explanation ?? `${c.inputSlug} ${c.operator} ${JSON.stringify(c.expectedValue)}`).join(" and ")}, then "${r.ruleName}" would apply.`,
      conditionsThatWouldChange: r.conditionResults.filter(c => !c.result).map(c => c.inputSlug),
    }));

  const avgConfidence = matchedRules.length > 0
    ? Math.round(matchedRules.reduce((s, r) => s + r.confidenceScore, 0) / matchedRules.length)
    : 50;

  return {
    decisionSlug,
    decisionName: decision.name,
    category: decision.category as any,
    rulesEvaluated: ruleResults,
    actionsTriggered: allActionsTriggered,
    outputSummary,
    explanation,
    alternativePaths,
    confidenceScore: avgConfidence,
    executionTimeMs: Date.now() - startTime,
    fromCache: false,
    offlineExecution: offlineMode,
    applicableLaws: (decision.applicableLaws as string[]) ?? [],
    applicableWorkflows: (decision.applicableWorkflows as string[]) ?? [],
  };
}

// ── Router ────────────────────────────────────────────────────────────────────

export const udreRouter = router({

  // ── Execute a decision ──────────────────────────────────────────────────────
  execute: publicProcedure
    .input(z.object({
      decisionSlug:     z.string(),
      context:          ExecutionContextSchema,
      jurisdictionCode: z.string().default("KE"),
      offlineMode:      z.boolean().default(false),
      sessionHash:      z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      const result = await executeDecision(
        input.decisionSlug,
        input.context as UDREExecutionContext,
        input.jurisdictionCode,
        input.offlineMode
      );

      // Persist execution record (anonymised)
      if (db && input.sessionHash) {
        try {
          await db.insert(udreExecutions).values({
            sessionHash: input.sessionHash,
            decisionSlug: input.decisionSlug,
            inputSnapshot: input.context,
            rulesEvaluated: result.rulesEvaluated.map(r => ({ ruleSlug: r.ruleSlug, matched: r.matched, reason: r.reason })),
            conditionsEvaluated: result.rulesEvaluated.flatMap(r => r.conditionResults),
            actionsTriggered: result.actionsTriggered,
            outputSummary: result.outputSummary,
            explanation: result.explanation,
            alternativePaths: result.alternativePaths,
            confidenceScore: result.confidenceScore,
            executionTimeMs: result.executionTimeMs,
            fromCache: false,
            offlineExecution: input.offlineMode,
            jurisdictionCode: input.jurisdictionCode,
          });
        } catch {}
      }

      return result;
    }),

  // ── Execute emergency routing ───────────────────────────────────────────────
  executeEmergency: publicProcedure
    .input(z.object({
      emergencyType:    z.string(),
      jurisdictionCode: z.string().default("KE"),
      context:          ExecutionContextSchema.optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [rule] = await db.select().from(udreEmergencyRules)
        .where(and(eq(udreEmergencyRules.emergencyType, input.emergencyType), eq(udreEmergencyRules.jurisdictionCode, input.jurisdictionCode), eq(udreEmergencyRules.isActive, true)))
        .orderBy(asc(udreEmergencyRules.priority)).limit(1);
      if (rule) return rule;

      // Fallback to global
      const [fallback] = await db.select().from(udreEmergencyRules)
        .where(and(eq(udreEmergencyRules.emergencyType, input.emergencyType), eq(udreEmergencyRules.isActive, true)))
        .orderBy(asc(udreEmergencyRules.priority)).limit(1);
      return fallback ?? null;
    }),

  // ── Get journey plan ────────────────────────────────────────────────────────
  getJourneyPlan: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [plan] = await db.select().from(udreJourneyPlans)
        .where(and(eq(udreJourneyPlans.slug, input.slug), eq(udreJourneyPlans.isActive, true))).limit(1);
      if (!plan) return null;

      const steps = await db.select().from(udreJourneySteps)
        .where(and(eq(udreJourneySteps.journeyPlanId, plan.id), eq(udreJourneySteps.isActive, true)))
        .orderBy(asc(udreJourneySteps.stepOrder));

      return { ...plan, steps };
    }),

  // ── List decisions ──────────────────────────────────────────────────────────
  listDecisions: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      category:         z.string().optional(),
      status:           z.string().default("active"),
      limit:            z.number().default(50),
      offset:           z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [
        eq(udreDecisions.jurisdictionCode, input.jurisdictionCode),
        eq(udreDecisions.status, input.status),
        eq(udreDecisions.isActive, true),
      ];
      if (input.category) conditions.push(eq(udreDecisions.category, input.category));
      return db.select().from(udreDecisions).where(and(...conditions))
        .orderBy(asc(udreDecisions.priority), asc(udreDecisions.name))
        .limit(input.limit).offset(input.offset);
    }),

  // ── UDRE Citizen-Facing Cross-Entity Query ─────────────────────────────────
  /**
   * udre.query — Feature Implementation 01 (FI-01)
   *
   * Read-only, public, cross-entity search across the four citizen-facing
   * knowledge domains: CKM Workflows, CKM Life Events, CKM Knowledge Articles,
   * and Taxonomy Categories. Results are normalised into a uniform shape so the
   * frontend UDRE-ResultRenderer can display them without entity-specific logic.
   *
   * Design constraints (from FEATURE-IMPLEMENTATION-01-UDRE-DECLARATION.md):
   * - No AI inference in this procedure; pure deterministic DB search.
   * - All four entity types are always queried in parallel (Promise.all).
   * - Results are ranked by entity-type priority: workflow > life_event > article > taxonomy.
   * - Caller may restrict entity types via the optional `entityTypes` filter.
   * - Gracefully returns empty arrays when the DB is unavailable.
   */
  query: publicProcedure
    .input(z.object({
      query:            z.string().min(1).max(300),
      jurisdictionCode: z.string().default("KE"),
      entityTypes:      z.array(
        z.enum(["workflow", "life_event", "knowledge_article", "taxonomy"])
      ).optional(),
      limit:            z.number().min(1).max(50).default(15),
    }))
    .query(async ({ input }) => {
      // ── FI-07: Emergency Fast-Path ──────────────────────────────────────────
      // Detect emergency keywords BEFORE any DB query. If matched, return an
      // emergencyRedirect payload immediately so the client can navigate to
      // /emergency without waiting for search results.
      // Keyword list is deterministic — no AI inference, pure string matching.
      // Deliberately still DB-free (FI-07's certified property: this must
      // work even when the database is unavailable) -- reconciliation with
      // the emergency_scenarios taxonomy (migration 0035) is done by
      // attaching a static scenarioKey to each keyword below, not by
      // querying the DB on every keystroke. A keyword with no clean 1:1
      // scenario (the bare emergency numbers) maps to null rather than
      // guessing.
      const EMERGENCY_KEYWORDS: readonly { keyword: string; scenarioKey: string | null }[] = [
        // Physical safety
        { keyword: "arrest", scenarioKey: "unlawful_arrest_detention" },
        { keyword: "arrested", scenarioKey: "unlawful_arrest_detention" },
        { keyword: "detained", scenarioKey: "unlawful_arrest_detention" },
        { keyword: "detention", scenarioKey: "unlawful_arrest_detention" },
        { keyword: "police brutality", scenarioKey: "unlawful_arrest_detention" },
        { keyword: "abduction", scenarioKey: "abduction_kidnapping" },
        { keyword: "kidnapped", scenarioKey: "abduction_kidnapping" },
        { keyword: "kidnapping", scenarioKey: "abduction_kidnapping" },
        { keyword: "missing person", scenarioKey: "missing_person" },
        { keyword: "domestic violence", scenarioKey: "domestic_violence" },
        { keyword: "gender violence", scenarioKey: "domestic_violence" },
        { keyword: "gbv", scenarioKey: "domestic_violence" },
        { keyword: "sexual assault", scenarioKey: "sexual_assault" },
        { keyword: "rape", scenarioKey: "sexual_assault" },
        { keyword: "femicide", scenarioKey: "femicide" },
        { keyword: "assault", scenarioKey: "physical_assault_or_threat" },
        { keyword: "attacked", scenarioKey: "physical_assault_or_threat" },
        { keyword: "threatened", scenarioKey: "physical_assault_or_threat" },
        // Medical
        { keyword: "medical emergency", scenarioKey: "medical_emergency" },
        { keyword: "ambulance", scenarioKey: "medical_emergency" },
        { keyword: "heart attack", scenarioKey: "cardiac_arrest" },
        { keyword: "stroke", scenarioKey: "stroke" },
        { keyword: "unconscious", scenarioKey: "unconscious_collapse" },
        { keyword: "overdose", scenarioKey: "overdose" },
        { keyword: "poisoning", scenarioKey: "poisoning" },
        { keyword: "suicide", scenarioKey: "suicide_self_harm" },
        { keyword: "self harm", scenarioKey: "suicide_self_harm" },
        { keyword: "mental health crisis", scenarioKey: "mental_health_crisis" },
        { keyword: "psychiatric emergency", scenarioKey: "mental_health_crisis" },
        // Disaster
        { keyword: "fire", scenarioKey: "structure_fire" },
        { keyword: "flood", scenarioKey: "flood" },
        { keyword: "building collapse", scenarioKey: "building_collapse" },
        { keyword: "gas leak", scenarioKey: "gas_leak" },
        { keyword: "explosion", scenarioKey: "explosion" },
        { keyword: "earthquake", scenarioKey: "earthquake" },
        { keyword: "landslide", scenarioKey: "landslide" },
        { keyword: "road accident", scenarioKey: "road_traffic_accident" },
        // Children & vulnerable persons
        { keyword: "child abuse", scenarioKey: "child_abuse" },
        { keyword: "child labour", scenarioKey: "child_labour" },
        { keyword: "trafficking", scenarioKey: "human_trafficking" },
        { keyword: "fgm", scenarioKey: "fgm" },
        // Rights violations
        { keyword: "torture", scenarioKey: "torture" },
        { keyword: "enforced disappearance", scenarioKey: "enforced_disappearance" },
        { keyword: "extrajudicial", scenarioKey: "extrajudicial_killing" },
        // Kenyan emergency numbers (citizen typing a number) -- not a
        // situation, so no scenario mapping.
        { keyword: "999", scenarioKey: null },
        { keyword: "112", scenarioKey: null },
      ] as const;
      const queryLower = input.query.toLowerCase().trim();
      const matchedEntry = EMERGENCY_KEYWORDS.find((entry) =>
        queryLower.includes(entry.keyword)
      );
      if (matchedEntry) {
        const route = matchedEntry.scenarioKey
          ? `/emergency?scenario=${encodeURIComponent(matchedEntry.scenarioKey)}`
          : "/emergency";
        return {
          query:             input.query,
          results:           [] as any[],
          total:             0,
          emergencyRedirect: {
            matched:     true,
            keyword:     matchedEntry.keyword,
            scenarioKey: matchedEntry.scenarioKey,
            route,
            message:  "We detected an urgent situation. Connecting you to emergency services now.",
          } as const,
        };
      }
      // ── Standard search ─────────────────────────────────────────────────────
      const db = await getDb();
      if (!db) return [] as any;
      const q = `%${input.query}%`;
      const jc = input.jurisdictionCode;
      const types = input.entityTypes ?? ["workflow", "life_event", "knowledge_article", "taxonomy"];

      type UDREQueryResult = {
        entityType: "workflow" | "life_event" | "knowledge_article" | "taxonomy";
        id: number;
        slug: string | null;
        title: string;
        summary: string | null;
        urgency?: string | null;
        domainTag?: string | null;
        verificationStatus?: string | null;
        estimatedDays?: number | null;
        icon?: string | null;
        colorToken?: string | null;
      };

      const results: UDREQueryResult[] = [];

      try {
        const [workflows, lifeEvents, articles, taxonomy] = await Promise.all([
          // ── Workflows ────────────────────────────────────────────────────────
          types.includes("workflow")
            ? db
                .select({
                  id:                 ckmWorkflows.id,
                  slug:               ckmWorkflows.slug,
                  title:              ckmWorkflows.title,
                  situation:          ckmWorkflows.situation,
                  domainTag:          ckmWorkflows.domainTag,
                  verificationStatus: ckmWorkflows.verificationStatus,
                  estimatedDays:      ckmWorkflows.estimatedDays,
                })
                .from(ckmWorkflows)
                .where(
                  and(
                    eq(ckmWorkflows.jurisdictionCode, jc),
                    eq(ckmWorkflows.isActive, true),
                    or(
                      like(ckmWorkflows.title, q),
                      like(ckmWorkflows.situation, q),
                      like(ckmWorkflows.purpose, q)
                    ) as any
                  )
                )
                .orderBy(asc(ckmWorkflows.title))
                .limit(input.limit)
            : Promise.resolve([]),

          // ── Life Events ──────────────────────────────────────────────────────
          types.includes("life_event")
            ? db
                .select({
                  id:          ckmLifeEvents.id,
                  slug:        ckmLifeEvents.slug,
                  name:        ckmLifeEvents.name,
                  description: ckmLifeEvents.description,
                  urgency:     ckmLifeEvents.urgency,
                  icon:        ckmLifeEvents.icon,
                })
                .from(ckmLifeEvents)
                .where(
                  and(
                    eq(ckmLifeEvents.jurisdictionCode, jc),
                    eq(ckmLifeEvents.isActive, true),
                    or(
                      like(ckmLifeEvents.name, q),
                      like(ckmLifeEvents.description, q)
                    ) as any
                  )
                )
                .orderBy(asc(ckmLifeEvents.name))
                .limit(input.limit)
            : Promise.resolve([]),

          // ── Knowledge Articles ───────────────────────────────────────────────
          types.includes("knowledge_article")
            ? db
                .select({
                  id:                 ckmKnowledgeArticles.id,
                  slug:               ckmKnowledgeArticles.slug,
                  title:              ckmKnowledgeArticles.title,
                  summary:            ckmKnowledgeArticles.summary,
                  verificationStatus: ckmKnowledgeArticles.verificationStatus,
                })
                .from(ckmKnowledgeArticles)
                .where(
                  and(
                    eq(ckmKnowledgeArticles.jurisdictionCode, jc),
                    eq(ckmKnowledgeArticles.isActive, true),
                    or(
                      like(ckmKnowledgeArticles.title, q),
                      like(ckmKnowledgeArticles.summary, q)
                    ) as any
                  )
                )
                .orderBy(asc(ckmKnowledgeArticles.title))
                .limit(input.limit)
            : Promise.resolve([]),

          // ── Taxonomy Categories ──────────────────────────────────────────────
          types.includes("taxonomy")
            ? db
                .select({
                  id:          taxonomyCategories.id,
                  slug:        taxonomyCategories.slug,
                  label:       taxonomyCategories.label,
                  description: taxonomyCategories.description,
                  icon:        taxonomyCategories.icon,
                  colorToken:  taxonomyCategories.colorToken,
                })
                .from(taxonomyCategories)
                .where(
                  and(
                    eq(taxonomyCategories.jurisdiction, jc),
                    eq(taxonomyCategories.isActive, true),
                    or(
                      like(taxonomyCategories.label, q),
                      like(taxonomyCategories.description, q),
                      like(taxonomyCategories.exampleQuery, q)
                    ) as any
                  )
                )
                .orderBy(asc(taxonomyCategories.sortOrder))
                .limit(input.limit)
            : Promise.resolve([]),
        ]);

        // Normalise and rank: workflow > life_event > article > taxonomy
        results.push(
          ...(workflows as any[]).map((w) => ({
            entityType: "workflow" as const,
            id:                 w.id,
            slug:               w.slug,
            title:              w.title,
            summary:            w.situation ?? null,
            domainTag:          w.domainTag ?? null,
            verificationStatus: w.verificationStatus ?? null,
            estimatedDays:      w.estimatedDays ?? null,
          })),
          ...(lifeEvents as any[]).map((e) => ({
            entityType: "life_event" as const,
            id:      e.id,
            slug:    e.slug,
            title:   e.name,
            summary: e.description ?? null,
            urgency: e.urgency ?? null,
            icon:    e.icon ?? null,
          })),
          ...(articles as any[]).map((a) => ({
            entityType: "knowledge_article" as const,
            id:                 a.id,
            slug:               a.slug,
            title:              a.title,
            summary:            a.summary ?? null,
            verificationStatus: a.verificationStatus ?? null,
          })),
          ...(taxonomy as any[]).map((t) => ({
            entityType: "taxonomy" as const,
            id:         t.id,
            slug:       t.slug,
            title:      t.label,
            summary:    t.description ?? null,
            icon:       t.icon ?? null,
            colorToken: t.colorToken ?? null,
          }))
        );
      } catch {
        // DB unavailable — return empty gracefully
      }

      return {
        query:   input.query,
        results: results.slice(0, input.limit),
        total:   results.length,
      };
    }),

  // ── Get decision with rules ─────────────────────────────────────────────────
  getDecision: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [decision] = await db.select().from(udreDecisions)
        .where(and(eq(udreDecisions.slug, input.slug), eq(udreDecisions.isActive, true))).limit(1);
      if (!decision) return null;

      const rules = await db.select().from(udreRules)
        .where(and(eq(udreRules.decisionId, decision.id), eq(udreRules.isActive, true)))
        .orderBy(asc(udreRules.priority));

      return { ...decision, rules };
    }),

  // ── Create decision ─────────────────────────────────────────────────────────
  createDecision: adminProcedure
    .input(z.object({
      slug:             z.string(),
      name:             z.string(),
      description:      z.string().optional(),
      category:         z.string(),
      jurisdictionCode: z.string().default("KE"),
      priority:         z.number().default(50),
      explanation:      z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(udreDecisions).values({
        slug: input.slug, name: input.name, description: input.description,
        category: input.category, jurisdictionCode: input.jurisdictionCode, priority: input.priority,
      });
      return { success: true };
    }),

  // ── Create rule ─────────────────────────────────────────────────────────────
  createRule: adminProcedure
    .input(z.object({
      decisionSlug:  z.string(),
      slug:          z.string(),
      name:          z.string(),
      purpose:       z.string().optional(),
      decisionType:  z.string().default("boolean"),
      priority:      z.number().default(50),
      explanation:   z.string().optional(),
      explanationSw: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const [decision] = await db.select({ id: udreDecisions.id }).from(udreDecisions)
        .where(eq(udreDecisions.slug, input.decisionSlug)).limit(1);
      if (!decision) throw new Error("Decision not found");

      await db.insert(udreRules).values({
        decisionId: decision.id, slug: input.slug, name: input.name, purpose: input.purpose,
        decisionType: input.decisionType, priority: input.priority,
        explanation: input.explanation, explanationSw: input.explanationSw,
      });
      return { success: true };
    }),

  // ── Add condition to rule ───────────────────────────────────────────────────
  addCondition: adminProcedure
    .input(z.object({
      ruleSlug:     z.string(),
      inputSlug:    z.string(),
      operator:     z.string(),
      value:        z.unknown(),
      valueType:    z.string().default("literal"),
      explanation:  z.string().optional(),
      groupOperator:z.enum(["AND", "OR", "NOT"]).default("AND"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const [rule] = await db.select({ id: udreRules.id }).from(udreRules).where(eq(udreRules.slug, input.ruleSlug)).limit(1);
      if (!rule) throw new Error("Rule not found");

      // Get or create root condition group
      let [group] = await db.select({ id: udreConditionGroups.id }).from(udreConditionGroups)
        .where(and(eq(udreConditionGroups.ruleId, rule.id), sql`${udreConditionGroups.parentGroupId} IS NULL`)).limit(1);
      if (!group) {
        [group] = await db.insert(udreConditionGroups).values({
          ruleId: rule.id, logicalOperator: input.groupOperator,
        }).returning({ id: udreConditionGroups.id });
      }

      await db.insert(udreConditions).values({
        groupId: group!.id, inputSlug: input.inputSlug, operator: input.operator,
        value: JSON.stringify(input.value), valueType: input.valueType, explanation: input.explanation,
      });
      return { success: true };
    }),

  // ── Add action to rule ──────────────────────────────────────────────────────
  addAction: adminProcedure
    .input(z.object({
      ruleSlug:       z.string(),
      actionType:     z.string(),
      parameters:     z.record(z.string(), z.unknown()).default({}),
      actionOrder:    z.number().default(0),
      outputVariable: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const [rule] = await db.select({ id: udreRules.id }).from(udreRules).where(eq(udreRules.slug, input.ruleSlug)).limit(1);
      if (!rule) throw new Error("Rule not found");

      await db.insert(udreActions).values({
        ruleId: rule.id, actionType: input.actionType, actionOrder: input.actionOrder,
        parameters: input.parameters, outputVariable: input.outputVariable,
      });
      return { success: true };
    }),

  // ── Test a rule ─────────────────────────────────────────────────────────────
  testRule: adminProcedure
    .input(z.object({
      ruleSlug:     z.string(),
      inputFixture: ExecutionContextSchema,
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { ruleResult: undefined, fullOutput: undefined };
      const [rule] = await db.select().from(udreRules).where(eq(udreRules.slug, input.ruleSlug)).limit(1);
      if (!rule) throw new Error("Rule not found");

      const [decision] = await db.select({ slug: udreDecisions.slug }).from(udreDecisions).where(eq(udreDecisions.id, rule.decisionId)).limit(1);
      if (!decision) throw new Error("Decision not found");

      const result = await executeDecision(
        decision.slug,
        input.inputFixture as UDREExecutionContext,
        "KE",
        false
      );

      const ruleResult = result.rulesEvaluated.find(r => r.ruleSlug === input.ruleSlug);
      return { ruleResult, fullOutput: result };
    }),

  // ── Detect conflicts ────────────────────────────────────────────────────────
  detectConflicts: adminProcedure
    .input(z.object({ decisionSlug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      // Return existing conflict log entries for this decision's rules
      return db.select({
        id: udreConflictLog.id, conflictType: udreConflictLog.conflictType,
        ruleSlugA: udreConflictLog.ruleSlugA, ruleSlugB: udreConflictLog.ruleSlugB,
        description: udreConflictLog.description, severity: udreConflictLog.severity,
        detectedAt: udreConflictLog.detectedAt,
      })
        .from(udreConflictLog)
        .innerJoin(udreRules, eq(udreConflictLog.ruleSlugA, udreRules.slug))
        .innerJoin(udreDecisions, eq(udreRules.decisionId, udreDecisions.id))
        .where(and(eq(udreDecisions.slug, input.decisionSlug), sql`${udreConflictLog.resolvedAt} IS NULL`))
        .orderBy(desc(udreConflictLog.detectedAt));
    }),

  // ── Get execution history ───────────────────────────────────────────────────
  getExecutionHistory: adminProcedure
    .input(z.object({
      decisionSlug: z.string().optional(),
      limit:        z.number().default(20),
      offset:       z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const cols = {
        id: udreExecutions.id, decisionSlug: udreExecutions.decisionSlug, confidenceScore: udreExecutions.confidenceScore,
        executionTimeMs: udreExecutions.executionTimeMs, fromCache: udreExecutions.fromCache,
        offlineExecution: udreExecutions.offlineExecution, jurisdictionCode: udreExecutions.jurisdictionCode,
        createdAt: udreExecutions.createdAt,
      };
      return db.select(cols).from(udreExecutions)
        .where(input.decisionSlug ? eq(udreExecutions.decisionSlug, input.decisionSlug) : undefined)
        .orderBy(desc(udreExecutions.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  // ── List inputs ─────────────────────────────────────────────────────────────
  listInputs: publicProcedure
    .input(z.object({ inputType: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(udreInputs.isActive, true)];
      if (input.inputType) conditions.push(eq(udreInputs.inputType, input.inputType));
      return db.select().from(udreInputs).where(and(...conditions)).orderBy(asc(udreInputs.name));
    }),

  // ── List emergency rules ────────────────────────────────────────────────────
  listEmergencyRules: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(udreEmergencyRules)
        .where(and(eq(udreEmergencyRules.jurisdictionCode, input.jurisdictionCode), eq(udreEmergencyRules.isActive, true)))
        .orderBy(asc(udreEmergencyRules.priority));
    }),

  // ── Dashboard stats ─────────────────────────────────────────────────────────
  getDashboardStats: adminProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return {};
      const [[{ totalDecisions }], [{ activeDecisions }], [{ totalRules }], [{ totalExecutions }], [{ recentExecutions }], [{ openConflicts }]] = await Promise.all([
        db.select({ totalDecisions: count() }).from(udreDecisions).where(eq(udreDecisions.jurisdictionCode, input.jurisdictionCode)),
        db.select({ activeDecisions: count() }).from(udreDecisions).where(and(eq(udreDecisions.jurisdictionCode, input.jurisdictionCode), eq(udreDecisions.status, "active"), eq(udreDecisions.isActive, true))),
        db.select({ totalRules: count() }).from(udreRules).innerJoin(udreDecisions, eq(udreRules.decisionId, udreDecisions.id))
          .where(and(eq(udreDecisions.jurisdictionCode, input.jurisdictionCode), eq(udreRules.isActive, true))),
        db.select({ totalExecutions: count() }).from(udreExecutions).where(eq(udreExecutions.jurisdictionCode, input.jurisdictionCode)),
        db.select({ recentExecutions: count() }).from(udreExecutions)
          .where(and(eq(udreExecutions.jurisdictionCode, input.jurisdictionCode), gt(udreExecutions.createdAt, sql`NOW() - INTERVAL '24 hours'`))),
        db.select({ openConflicts: count() }).from(udreConflictLog).where(sql`${udreConflictLog.resolvedAt} IS NULL`),
      ]);

      const categoryBreakdown = await db.select({ category: udreDecisions.category, count: count() })
        .from(udreDecisions)
        .where(and(eq(udreDecisions.jurisdictionCode, input.jurisdictionCode), eq(udreDecisions.isActive, true)))
        .groupBy(udreDecisions.category)
        .orderBy(desc(count()));

      const [avgConfidenceRow] = await db.select({ avgScore: avg(udreExecutions.confidenceScore) })
        .from(udreExecutions)
        .where(and(eq(udreExecutions.jurisdictionCode, input.jurisdictionCode), gt(udreExecutions.createdAt, sql`NOW() - INTERVAL '7 days'`)));

      return {
        totalDecisions, activeDecisions, totalRules, totalExecutions, recentExecutions, openConflicts,
        categoryBreakdown,
        avgConfidenceLast7Days: avgConfidenceRow?.avgScore ? Number(avgConfidenceRow.avgScore).toFixed(1) : null,
      };
    }),
});
