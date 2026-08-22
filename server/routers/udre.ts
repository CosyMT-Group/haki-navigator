/**
 * Universal Decision & Rules Engine (UDRE) — tRPC Router
 * Phase 24: Haki Navigator
 *
 * DESIGN PRINCIPLE:
 * - Rules determine outcomes. AI explains them.
 * - Application code contains ZERO business logic.
 * - All decisions originate from reusable, declarative, versioned rules.
 */

import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb, db } from "../db";
import {
  ckmWorkflows,
  ckmLifeEvents,
  ckmKnowledgeArticles,
  taxonomyCategories,
} from "../../drizzle/schema";
import { eq, and, like, or, asc } from "drizzle-orm";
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

  // 1. Load decision
  const decision = await (db as any).query?.udreDecisions?.findFirst?.({
    where: (t: any, { eq, and }: any) =>
      and(eq(t.slug, decisionSlug), eq(t.isActive, 1)),
  }) ?? await (db as any).select?.().from?.("udre_decisions")
    .where?.(`slug = '${decisionSlug}' AND isActive = 1`)
    .get?.();

  if (!decision) {
    return {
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
    };
  }

  // 2. Load rules ordered by priority
  const rules = await (db as any).all?.(
    `SELECT r.*, 
     (SELECT json_group_array(json_object(
       'id', cg.id, 'logicalOperator', cg.logicalOperator, 'groupOrder', cg.groupOrder,
       'parentGroupId', cg.parentGroupId
     )) FROM udre_condition_groups cg WHERE cg.ruleId = r.id AND cg.isActive = 1) as conditionGroupsJson,
     (SELECT json_group_array(json_object(
       'id', c.id, 'groupId', c.groupId, 'inputSlug', c.inputSlug, 'operator', c.operator,
       'value', c.value, 'valueType', c.valueType, 'explanation', c.explanation
     )) FROM udre_conditions c 
     INNER JOIN udre_condition_groups cg ON c.groupId = cg.id
     WHERE cg.ruleId = r.id AND c.isActive = 1) as conditionsJson,
     (SELECT json_group_array(json_object(
       'id', a.id, 'actionType', a.actionType, 'actionOrder', a.actionOrder,
       'parameters', a.parameters, 'outputVariable', a.outputVariable
     )) FROM udre_actions a WHERE a.ruleId = r.id AND a.isActive = 1 ORDER BY a.actionOrder) as actionsJson
     FROM udre_rules r
     WHERE r.decisionId = ? AND r.isActive = 1
     ORDER BY r.priority ASC`,
    [decision.id]
  ) ?? [];

  const ruleResults: UDRERuleResult[] = [];
  const allActionsTriggered: UDREActionResult[] = [];
  const outputContext: Record<string, unknown> = {};
  let totalConditionResults: UDREConditionResult[] = [];

  // 3. Evaluate each rule
  for (const rule of rules) {
    let conditionGroups: any[] = [];
    let conditions: any[] = [];
    let actions: any[] = [];

    try { conditionGroups = JSON.parse(rule.conditionGroupsJson || "[]"); } catch {}
    try { conditions = JSON.parse(rule.conditionsJson || "[]"); } catch {}
    try { actions = JSON.parse(rule.actionsJson || "[]"); } catch {}

    // Check exception conditions
    if (rule.exceptionConditions) {
      try {
        const exc = JSON.parse(rule.exceptionConditions);
        if (exc && exc.conditions) {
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
      } catch {}
    }

    // Build condition group tree
    const rootGroups = conditionGroups.filter((g: any) => !g.parentGroupId);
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
        const groupConditions = conditions.filter((c: any) => c.groupId === group.id);
        const childGroups = conditionGroups
          .filter((g: any) => g.parentGroupId === group.id)
          .map((child: any) => ({
            ...child,
            conditions: conditions.filter((c: any) => c.groupId === child.id),
            childGroups: [],
          }));

        const { result, conditionResults } = evaluateConditionGroup(
          { logicalOperator: group.logicalOperator, conditions: groupConditions, childGroups },
          context
        );
        ruleMatched = ruleMatched && result;
        ruleConditionResults.push(...conditionResults);
      }
    }

    totalConditionResults.push(...ruleConditionResults);

    const ruleActionResults: UDREActionResult[] = [];

    if (ruleMatched) {
      // Dispatch actions
      for (const action of actions) {
        let params: Record<string, unknown> = {};
        try { params = JSON.parse(action.parameters || "{}"); } catch {}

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
    category: decision.category,
    rulesEvaluated: ruleResults,
    actionsTriggered: allActionsTriggered,
    outputSummary,
    explanation,
    alternativePaths,
    confidenceScore: avgConfidence,
    executionTimeMs: Date.now() - startTime,
    fromCache: false,
    offlineExecution: offlineMode,
    applicableLaws: (() => { try { return JSON.parse(decision.applicableLaws || "[]"); } catch { return []; } })(),
    applicableWorkflows: (() => { try { return JSON.parse(decision.applicableWorkflows || "[]"); } catch { return []; } })(),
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
      if (!db) return [] as any;
      const result = await executeDecision(
        input.decisionSlug,
        input.context as UDREExecutionContext,
        input.jurisdictionCode,
        input.offlineMode
      );

      // Persist execution record (anonymised)
      if (input.sessionHash) {
        try {
          await (db as any).run?.(
            `INSERT INTO udre_executions (sessionHash, decisionSlug, inputSnapshot, rulesEvaluated, conditionsEvaluated, actionsTriggered, outputSummary, explanation, alternativePaths, confidenceScore, executionTimeMs, fromCache, offlineExecution, jurisdictionCode)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              input.sessionHash,
              input.decisionSlug,
              JSON.stringify(input.context),
              JSON.stringify(result.rulesEvaluated.map(r => ({ ruleSlug: r.ruleSlug, matched: r.matched, reason: r.reason }))),
              JSON.stringify(result.rulesEvaluated.flatMap(r => r.conditionResults)),
              JSON.stringify(result.actionsTriggered),
              JSON.stringify(result.outputSummary),
              result.explanation,
              JSON.stringify(result.alternativePaths),
              result.confidenceScore,
              result.executionTimeMs,
              0,
              input.offlineMode ? 1 : 0,
              input.jurisdictionCode,
            ]
          );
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
      if (!db) return [] as any;
      const rule = await (db as any).get?.(
        `SELECT * FROM udre_emergency_rules WHERE emergencyType = ? AND jurisdictionCode = ? AND isActive = 1 ORDER BY priority ASC LIMIT 1`,
        [input.emergencyType, input.jurisdictionCode]
      );

      if (!rule) {
        // Fallback to global
        const fallback = await (db as any).get?.(
          `SELECT * FROM udre_emergency_rules WHERE emergencyType = ? AND isActive = 1 ORDER BY priority ASC LIMIT 1`,
          [input.emergencyType]
        );
        return fallback ?? null;
      }

      return {
        ...rule,
        immediateActions: (() => { try { return JSON.parse(rule.immediateActions); } catch { return []; } })(),
        primaryContacts:  (() => { try { return JSON.parse(rule.primaryContacts); } catch { return []; } })(),
        escalationPath:   (() => { try { return JSON.parse(rule.escalationPath || "[]"); } catch { return []; } })(),
        safetyProtocol:   (() => { try { return JSON.parse(rule.safetyProtocol || "[]"); } catch { return []; } })(),
        evidenceGuidance: (() => { try { return JSON.parse(rule.evidenceGuidance || "[]"); } catch { return []; } })(),
      };
    }),

  // ── Get journey plan ────────────────────────────────────────────────────────
  getJourneyPlan: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const plan = await (db as any).get?.(
        `SELECT * FROM udre_journey_plans WHERE slug = ? AND isActive = 1`,
        [input.slug]
      );
      if (!plan) return null;

      const steps = await (db as any).all?.(
        `SELECT * FROM udre_journey_steps WHERE journeyPlanId = ? AND isActive = 1 ORDER BY stepOrder ASC`,
        [plan.id]
      ) ?? [];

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
      if (!db) return [] as any;
      let sql = `SELECT * FROM udre_decisions WHERE jurisdictionCode = ? AND status = ? AND isActive = 1`;
      const params: unknown[] = [input.jurisdictionCode, input.status];
      if (input.category) { sql += ` AND category = ?`; params.push(input.category); }
      sql += ` ORDER BY priority ASC, name ASC LIMIT ? OFFSET ?`;
      params.push(input.limit, input.offset);
      return await (db as any).all?.(sql, params) ?? [];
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
      if (!db) return [] as any;
      const decision = await (db as any).get?.(
        `SELECT * FROM udre_decisions WHERE slug = ? AND isActive = 1`,
        [input.slug]
      );
      if (!decision) return null;

      const rules = await (db as any).all?.(
        `SELECT * FROM udre_rules WHERE decisionId = ? AND isActive = 1 ORDER BY priority ASC`,
        [decision.id]
      ) ?? [];

      return { ...decision, rules };
    }),

  // ── Create decision ─────────────────────────────────────────────────────────
  createDecision: protectedProcedure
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
      if (!db) return [] as any;
      await (db as any).run?.(
        `INSERT INTO udre_decisions (slug, name, description, category, jurisdictionCode, priority)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [input.slug, input.name, input.description, input.category, input.jurisdictionCode, input.priority]
      );
      return { success: true };
    }),

  // ── Create rule ─────────────────────────────────────────────────────────────
  createRule: protectedProcedure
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
      if (!db) return [] as any;
      const decision = await (db as any).get?.(
        `SELECT id FROM udre_decisions WHERE slug = ?`, [input.decisionSlug]
      );
      if (!decision) throw new Error("Decision not found");

      await (db as any).run?.(
        `INSERT INTO udre_rules (decisionId, slug, name, purpose, decisionType, priority, explanation, explanationSw)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [decision.id, input.slug, input.name, input.purpose, input.decisionType, input.priority, input.explanation, input.explanationSw]
      );
      return { success: true };
    }),

  // ── Add condition to rule ───────────────────────────────────────────────────
  addCondition: protectedProcedure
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
      if (!db) return [] as any;
      const rule = await (db as any).get?.(`SELECT id FROM udre_rules WHERE slug = ?`, [input.ruleSlug]);
      if (!rule) throw new Error("Rule not found");

      // Get or create root condition group
      let group = await (db as any).get?.(
        `SELECT id FROM udre_condition_groups WHERE ruleId = ? AND parentGroupId IS NULL LIMIT 1`,
        [rule.id]
      );
      if (!group) {
        await (db as any).run?.(
          `INSERT INTO udre_condition_groups (ruleId, logicalOperator) VALUES (?, ?)`,
          [rule.id, input.groupOperator]
        );
        group = await (db as any).get?.(
          `SELECT id FROM udre_condition_groups WHERE ruleId = ? AND parentGroupId IS NULL LIMIT 1`,
          [rule.id]
        );
      }

      await (db as any).run?.(
        `INSERT INTO udre_conditions (groupId, inputSlug, operator, value, valueType, explanation)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [group.id, input.inputSlug, input.operator, JSON.stringify(input.value), input.valueType, input.explanation]
      );
      return { success: true };
    }),

  // ── Add action to rule ──────────────────────────────────────────────────────
  addAction: protectedProcedure
    .input(z.object({
      ruleSlug:       z.string(),
      actionType:     z.string(),
      parameters:     z.record(z.string(), z.unknown()).default({}),
      actionOrder:    z.number().default(0),
      outputVariable: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rule = await (db as any).get?.(`SELECT id FROM udre_rules WHERE slug = ?`, [input.ruleSlug]);
      if (!rule) throw new Error("Rule not found");

      await (db as any).run?.(
        `INSERT INTO udre_actions (ruleId, actionType, actionOrder, parameters, outputVariable)
         VALUES (?, ?, ?, ?, ?)`,
        [rule.id, input.actionType, input.actionOrder, JSON.stringify(input.parameters), input.outputVariable]
      );
      return { success: true };
    }),

  // ── Test a rule ─────────────────────────────────────────────────────────────
  testRule: protectedProcedure
    .input(z.object({
      ruleSlug:     z.string(),
      inputFixture: ExecutionContextSchema,
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rule = await (db as any).get?.(`SELECT * FROM udre_rules WHERE slug = ?`, [input.ruleSlug]);
      if (!rule) throw new Error("Rule not found");

      const decision = await (db as any).get?.(`SELECT slug FROM udre_decisions WHERE id = ?`, [rule.decisionId]);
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
  detectConflicts: protectedProcedure
    .input(z.object({ decisionSlug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      // Return existing conflict log entries for this decision's rules
      const conflicts = await (db as any).all?.(
        `SELECT cl.* FROM udre_conflict_log cl
         INNER JOIN udre_rules ra ON cl.ruleSlugA = ra.slug
         INNER JOIN udre_decisions d ON ra.decisionId = d.id
         WHERE d.slug = ? AND cl.resolvedAt IS NULL
         ORDER BY cl.detectedAt DESC`,
        [input.decisionSlug]
      ) ?? [];
      return conflicts;
    }),

  // ── Get execution history ───────────────────────────────────────────────────
  getExecutionHistory: protectedProcedure
    .input(z.object({
      decisionSlug: z.string().optional(),
      limit:        z.number().default(20),
      offset:       z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      let sql = `SELECT id, decisionSlug, confidenceScore, executionTimeMs, fromCache, offlineExecution, jurisdictionCode, createdAt FROM udre_executions WHERE 1=1`;
      const params: unknown[] = [];
      if (input.decisionSlug) { sql += ` AND decisionSlug = ?`; params.push(input.decisionSlug); }
      sql += ` ORDER BY createdAt DESC LIMIT ? OFFSET ?`;
      params.push(input.limit, input.offset);
      return await (db as any).all?.(sql, params) ?? [];
    }),

  // ── List inputs ─────────────────────────────────────────────────────────────
  listInputs: publicProcedure
    .input(z.object({ inputType: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      let sql = `SELECT * FROM udre_inputs WHERE isActive = 1`;
      const params: unknown[] = [];
      if (input.inputType) { sql += ` AND inputType = ?`; params.push(input.inputType); }
      sql += ` ORDER BY name ASC`;
      return await (db as any).all?.(sql, params) ?? [];
    }),

  // ── List emergency rules ────────────────────────────────────────────────────
  listEmergencyRules: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      return await (db as any).all?.(
        `SELECT * FROM udre_emergency_rules WHERE jurisdictionCode = ? AND isActive = 1 ORDER BY priority ASC`,
        [input.jurisdictionCode]
      ) ?? [];
    }),

  // ── Dashboard stats ─────────────────────────────────────────────────────────
  getDashboardStats: protectedProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [totalDecisions, activeDecisions, totalRules, totalExecutions, recentExecutions, conflicts] =
        await Promise.all([
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_decisions WHERE jurisdictionCode = ?`, [input.jurisdictionCode]),
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_decisions WHERE jurisdictionCode = ? AND status = 'active' AND isActive = 1`, [input.jurisdictionCode]),
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_rules r INNER JOIN udre_decisions d ON r.decisionId = d.id WHERE d.jurisdictionCode = ? AND r.isActive = 1`, [input.jurisdictionCode]),
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_executions WHERE jurisdictionCode = ?`, [input.jurisdictionCode]),
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_executions WHERE jurisdictionCode = ? AND createdAt > datetime('now', '-24 hours')`, [input.jurisdictionCode]),
          (db as any).get?.(`SELECT COUNT(*) as count FROM udre_conflict_log WHERE resolvedAt IS NULL`),
        ]);

      const categoryBreakdown = await (db as any).all?.(
        `SELECT category, COUNT(*) as count FROM udre_decisions WHERE jurisdictionCode = ? AND isActive = 1 GROUP BY category ORDER BY count DESC`,
        [input.jurisdictionCode]
      ) ?? [];

      const avgConfidence = await (db as any).get?.(
        `SELECT AVG(confidenceScore) as avg FROM udre_executions WHERE jurisdictionCode = ? AND createdAt > datetime('now', '-7 days')`,
        [input.jurisdictionCode]
      );

      return {
        totalDecisions: totalDecisions?.count ?? 0,
        activeDecisions: activeDecisions?.count ?? 0,
        totalRules: totalRules?.count ?? 0,
        totalExecutions: totalExecutions?.count ?? 0,
        recentExecutions: recentExecutions?.count ?? 0,
        openConflicts: conflicts?.count ?? 0,
        categoryBreakdown,
        avgConfidenceLast7Days: avgConfidence?.avg ? Number(avgConfidence.avg).toFixed(1) : null,
      };
    }),
});
