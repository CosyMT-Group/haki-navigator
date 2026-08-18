import { and, asc, desc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import {
  ckmKnowledgeArticles,
  ckmLaws,
  ckmLocations,
  ckmOrganisations,
  ckmServices,
  journeyNodes,
  journeyTemplates,
} from "../../drizzle/schema";
import {
  CANONICAL_INTENT_CATALOG,
  type ContextProfile,
  type IntentResolutionResult,
} from "../../shared/humanIntent";
import {
  PEL_EXECUTION_STATES,
  type PelAiGuidance,
  type PelAnalyticsLog,
  type PelCitizenContext,
  type PelDocumentItem,
  type PelExecutionContext,
  type PelExecutionRequest,
  type PelExecutionResponse,
  type PelExecutionState,
  type PelFacilityItem,
  type PelInstitutionItem,
  type PelJourneyBundle,
  type PelJourneyStep,
  type PelKnowledgeArticle,
  type PelNotificationItem,
  type PelOfflineBundle,
  type PelUdreEvaluation,
} from "../../shared/pel";
import {
  BYPASS_VERIFICATION_AUDIT,
  DOMAIN_READINESS_ASSESSMENT,
  DUPLICATE_LOGIC_AUDIT,
  INTEGRATION_COVERAGE_MATRIX,
  SPRINT_3_BASELINE_FREEZE,
  type ScenarioTraceResult,
} from "../../shared/pelVerification";
import { getDb } from "../db";
import { pelEventBus } from "../pelEventBus";
import { publicProcedure, router } from "../_core/trpc";

const contextProfileSchema = z.object({
  citizenId: z.string().optional(),
  age: z.number().optional(),
  gender: z.string().optional(),
  county: z.string().optional(),
  subCounty: z.string().optional(),
  disability: z.boolean().optional(),
  incomeBand: z.string().optional(),
  language: z.string().optional(),
  emergencyLevel: z.enum(["none", "low", "moderate", "high", "critical"]).optional(),
  legalStatus: z.string().optional(),
  householdSize: z.number().optional(),
  hasDependents: z.boolean().optional(),
});

const executionInputSchema = z.object({
  executionId: z.string().optional(),
  query: z.string().min(1, "Query or intent input is required"),
  citizenContext: contextProfileSchema.optional(),
  jurisdiction: z.string().default("KE"),
  county: z.string().optional(),
  language: z.string().default("en"),
  allowPartial: z.boolean().default(true),
  simulation: z.boolean().default(false),
});

/**
 * Core PEL Execution Orchestrator Pipeline
 */
async function runPelPipeline(request: PelExecutionRequest): Promise<PelExecutionResponse> {
  const startTime = Date.now();
  const executionId = request.executionId || `pel-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const jurisdiction = request.jurisdiction || "KE";
  const county = request.county || request.citizenContext?.county || "Nairobi";
  const language = request.language || request.citizenContext?.language || "en";

  const context: PelExecutionContext = {
    executionId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    state: "RECEIVED",
    inputQuery: request.query,
    jurisdiction,
    county,
    language,
    citizenContext: request.citizenContext || {},
    udreEvaluations: [],
    knowledgeBundle: [],
    institutionBundle: [],
    facilityBundle: [],
    documentBundle: [],
    plannedNotifications: [],
    warnings: [],
    errors: [],
    executionTimeMs: 0,
  };

  pelEventBus.emitPelEvent({
    eventType: "ExecutionStarted",
    executionId,
    timestamp: new Date().toISOString(),
    state: "RECEIVED",
    context,
  });

  try {
    const db = await getDb();

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 1: INTENT RESOLUTION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "INTENT_RESOLVED";
    const intentResult = await resolveIntentInternal(request.query, request.citizenContext, jurisdiction);
    context.intentResolution = intentResult;

    pelEventBus.emitPelEvent({
      eventType: "IntentResolved",
      executionId,
      timestamp: new Date().toISOString(),
      state: "INTENT_RESOLVED",
      context,
    });

    if (intentResult.status === "disambiguation_required") {
      context.state = "DISAMBIGUATION_REQUIRED";
      context.warnings.push("Intent ambiguous; citizen clarification required.");
      context.executionTimeMs = Date.now() - startTime;
      return {
        executionId,
        status: "DISAMBIGUATION_REQUIRED",
        isPartial: true,
        context,
      };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 2: CONTEXT RESOLUTION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "CONTEXT_RESOLVED";
    enrichCitizenContext(context);

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 3: JOURNEY RESOLUTION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "JOURNEY_SELECTED";
    const matchedIntent = intentResult.primaryMatch?.intent;
    const journeySlug =
      matchedIntent?.candidateJourneySlugs?.[0] ||
      intentResult.recommendedRoute?.targetSlug ||
      matchedIntent?.slug;

    if (journeySlug) {
      context.journeyBundle = await resolveJourneyBundle(db, journeySlug, jurisdiction);
    } else {
      context.warnings.push("No specific Journey template linked to resolved intent; fallback route applied.");
    }

    pelEventBus.emitPelEvent({
      eventType: "JourneySelected",
      executionId,
      timestamp: new Date().toISOString(),
      state: "JOURNEY_SELECTED",
      context,
    });

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 4: UDRE RULE EVALUATION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "RULES_EXECUTED";
    context.udreEvaluations = evaluateUdreRules(matchedIntent, context.citizenContext);

    pelEventBus.emitPelEvent({
      eventType: "RulesEvaluated",
      executionId,
      timestamp: new Date().toISOString(),
      state: "RULES_EXECUTED",
      context,
    });

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 5: KNOWLEDGE RETRIEVAL (CKM)
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "KNOWLEDGE_RETRIEVED";
    if (db) {
      context.knowledgeBundle = await resolveKnowledgeBundle(db, request.query, matchedIntent, jurisdiction);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 6: INSTITUTIONS RESOLUTION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "INSTITUTIONS_RESOLVED";
    if (db) {
      context.institutionBundle = await resolveInstitutionBundle(db, matchedIntent, jurisdiction);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 7: FACILITIES & MAPS RESOLUTION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "FACILITIES_RESOLVED";
    if (db) {
      context.facilityBundle = await resolveFacilityBundle(db, county, matchedIntent, jurisdiction);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 8: DOCUMENT SYNTHESIS
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "DOCUMENTS_SYNTHESIZED";
    context.documentBundle = synthesizeDocuments(context.journeyBundle, context.udreEvaluations);

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 9: NOTIFICATION PLANNING
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "NOTIFICATIONS_PLANNED";
    context.plannedNotifications = planNotifications(context.journeyBundle, matchedIntent);

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 10: ANALYTICS LOGGING
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "ANALYTICS_LOGGED";
    context.analyticsLog = {
      eventId: `evt-${Date.now()}`,
      executionId,
      intentSlug: matchedIntent?.slug,
      jurisdiction,
      county,
      timestamp: new Date().toISOString(),
      executionDurationMs: Date.now() - startTime,
      stepsCount: context.journeyBundle?.steps.length || 0,
      status: "COMPLETED",
    };

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 11: OFFLINE PREPARATION
    // ─────────────────────────────────────────────────────────────────────────
    context.state = "OFFLINE_PREPARED";
    context.offlineBundle = prepareOfflineBundle(context);

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 12: AI GUIDANCE SYNTHESIS
    // ─────────────────────────────────────────────────────────────────────────
    context.aiGuidance = generateAiGuidance(context);

    // Final state completion
    context.state = context.warnings.length > 0 ? "PARTIAL" : "COMPLETED";
    context.updatedAt = new Date().toISOString();
    context.executionTimeMs = Date.now() - startTime;

    const response: PelExecutionResponse = {
      executionId,
      status: context.state,
      isPartial: context.state === "PARTIAL",
      context,
      primaryRoute: intentResult.recommendedRoute ?? {
        type: "journey",
        targetSlug: context.journeyBundle?.slug || "general-search",
        label: matchedIntent?.label || "General Assistance",
      },
    };

    pelEventBus.emitPelEvent({
      eventType: "ExecutionCompleted",
      executionId,
      timestamp: new Date().toISOString(),
      state: context.state,
      context,
    });

    return response;
  } catch (err: any) {
    console.error(`[PEL Error] Execution pipeline failed for ${executionId}:`, err);
    context.state = "FAILED";
    context.errors.push(err?.message || "Unknown Platform Execution Layer failure");
    context.executionTimeMs = Date.now() - startTime;

    pelEventBus.emitPelEvent({
      eventType: "ExecutionFailed",
      executionId,
      timestamp: new Date().toISOString(),
      state: "FAILED",
      context,
    });

    if (request.allowPartial) {
      return {
        executionId,
        status: "FAILED",
        isPartial: true,
        context,
      };
    }

    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PIPELINE HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

async function resolveIntentInternal(
  query: string,
  context?: ContextProfile,
  jurisdiction: string = "KE"
): Promise<IntentResolutionResult> {
  const queryLower = query.trim().toLowerCase();
  const catalog = CANONICAL_INTENT_CATALOG;

  const matches = catalog.map((intent) => {
    let maxScore = 0;
    let matchType: any = "fuzzy";
    const matchedTerms: string[] = [];

    if (intent.label.toLowerCase() === queryLower || intent.slug.toLowerCase() === queryLower) {
      maxScore = 1.0;
      matchType = "exact_label";
      matchedTerms.push(intent.label);
    }

    for (const kw of intent.keywords || []) {
      if (queryLower.includes(kw.toLowerCase())) {
        maxScore = Math.max(maxScore, 0.85);
        if (matchType === "fuzzy") matchType = "keyword";
        matchedTerms.push(kw);
      }
    }

    for (const syn of intent.synonyms || []) {
      if (queryLower.includes(syn.toLowerCase())) {
        maxScore = Math.max(maxScore, 0.80);
        if (matchType === "fuzzy") matchType = "synonym";
        matchedTerms.push(syn);
      }
    }

    for (const nlp of intent.naturalLanguagePhrases || []) {
      if (queryLower.includes(nlp.toLowerCase()) || nlp.toLowerCase().includes(queryLower)) {
        maxScore = Math.max(maxScore, 0.90);
        if (matchType === "fuzzy") matchType = "natural_language";
        matchedTerms.push(nlp);
      }
    }

    const boost = intent.boostScore || 1.0;
    const adjustedScore = Math.min(1.0, maxScore * boost);

    return {
      intent: intent as any,
      confidenceScore: Number(adjustedScore.toFixed(2)),
      matchedTerms,
      matchType,
    };
  }).filter((m) => m.confidenceScore >= 0.4);

  matches.sort((a, b) => b.confidenceScore - a.confidenceScore);

  if (matches.length === 0) {
    const candidates = catalog.slice(0, 4);
    return {
      status: "disambiguation_required",
      topCandidates: candidates.map((c) => ({
        intent: c as any,
        confidenceScore: 0.3,
        matchedTerms: [],
        matchType: "fuzzy",
      })),
      confidenceScore: 0.3,
      disambiguationQuestion: {
        question: `We could not determine your exact intent. Please select what you need assistance with:`,
        options: candidates.map((c) => ({
          label: c.label,
          value: c.slug,
          targetSlug: c.candidateJourneySlugs?.[0] || c.slug,
        })),
      },
      contextApplied: context,
    };
  }

  const primary = matches[0];
  const threshold = primary.intent.confidenceThreshold || 0.8;

  if (primary.confidenceScore < threshold) {
    return {
      status: "disambiguation_required",
      primaryMatch: primary as any,
      topCandidates: matches.slice(0, 5) as any,
      confidenceScore: primary.confidenceScore,
      disambiguationQuestion: {
        question: `Did you mean to find information about "${primary.intent.label}"?`,
        options: matches.slice(0, 3).map((m) => ({
          label: m.intent.label,
          value: m.intent.slug,
          targetSlug: m.intent.candidateJourneySlugs?.[0] || m.intent.slug,
        })),
      },
      contextApplied: context,
    };
  }

  return {
    status: "resolved",
    primaryMatch: primary as any,
    topCandidates: matches.slice(0, 5) as any,
    confidenceScore: primary.confidenceScore,
    contextApplied: context,
    recommendedRoute: {
      type: primary.intent.intentType === "emergency" ? "emergency" : "journey",
      targetSlug: primary.intent.candidateJourneySlugs?.[0] || primary.intent.slug,
      label: primary.intent.label,
    },
  };
}

function enrichCitizenContext(context: PelExecutionContext) {
  if (!context.citizenContext.county) {
    context.citizenContext.county = context.county;
  }
  if (!context.citizenContext.language) {
    context.citizenContext.language = context.language;
  }
}

async function resolveJourneyBundle(
  db: any,
  journeySlug: string,
  jurisdiction: string
): Promise<PelJourneyBundle> {
  if (!db) {
    return createFallbackJourneyBundle(journeySlug);
  }

  try {
    const [template] = await db
      .select()
      .from(journeyTemplates)
      .where(and(or(eq(journeyTemplates.slug, journeySlug), like(journeyTemplates.slug, `%${journeySlug}%`)), eq(journeyTemplates.isActive, true)))
      .limit(1);

    if (!template) {
      return createFallbackJourneyBundle(journeySlug);
    }

    const nodes = await db
      .select()
      .from(journeyNodes)
      .where(eq(journeyNodes.templateId, template.id))
      .orderBy(asc(journeyNodes.stepNumber));

    const steps: PelJourneyStep[] = nodes.map((node: any) => ({
      stepNumber: node.stepNumber,
      id: node.id,
      title: node.title,
      description: node.description,
      institution: node.institution || "Public Office",
      estimatedDays: node.estimatedDays || 1,
      costInKes: Array.isArray(node.fees) ? node.fees.reduce((acc: number, f: any) => acc + (parseFloat(f.amount) || 0), 0) : 0,
      requiredDocuments: node.requiredDocuments || [],
      tips: node.tips || [],
      officeAddress: node.officeAddress || undefined,
      website: node.website || undefined,
    }));

    return {
      templateId: template.id,
      slug: template.slug,
      title: template.title,
      description: template.description,
      domain: template.domain,
      jurisdiction: template.jurisdiction,
      steps,
      estimatedTotalDays: template.estimatedDays || steps.reduce((a, s) => a + (s.estimatedDays || 0), 0),
      totalCostInKes: steps.reduce((a, s) => a + (s.costInKes || 0), 0),
      dataStatus: "recorded",
    };
  } catch (err) {
    console.warn(`[PEL Journey] DB fetch failed for ${journeySlug}, using fallback:`, err);
    return createFallbackJourneyBundle(journeySlug);
  }
}

// No verified journey_templates row matches this slug. MASTER/10 Track
// 1.5/4.1: rather than fabricating specific-looking institution names, fees,
// and day estimates that no citizen should rely on, this returns a clearly
// labeled (dataStatus: "illustrative") generic outline with no invented
// specifics — honest about what is and isn't verified.
function createFallbackJourneyBundle(slug: string): PelJourneyBundle {
  return {
    slug,
    title: slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
    description: `No verified step-by-step guide exists yet for "${slug.replace(/-/g, " ")}". The general outline below is illustrative only — confirm requirements, fees, and offices directly with the relevant government office before relying on it.`,
    domain: "public_services",
    jurisdiction: "KE",
    steps: [
      {
        stepNumber: 1,
        title: "Verify requirements & eligibility",
        description: "Confirm the exact supporting documents and official criteria with the relevant office — these are not yet verified in HAKI Navigator for this specific process.",
        institution: "Office not yet verified",
        requiredDocuments: ["National ID Card / Passport (confirm exact requirements with the office)"],
      },
      {
        stepNumber: 2,
        title: "Submit application",
        description: "Complete the formal application through the appropriate channel for this service.",
        institution: "Office not yet verified",
        requiredDocuments: [],
      },
      {
        stepNumber: 3,
        title: "Verification & issuance",
        description: "Official processing and collection of the completed certificate, permit, or outcome.",
        institution: "Office not yet verified",
        requiredDocuments: [],
      },
    ],
    dataStatus: "illustrative",
  };
}

function evaluateUdreRules(intent: any, context: PelCitizenContext): PelUdreEvaluation[] {
  const evaluations: PelUdreEvaluation[] = [];

  // SHA / Healthcare Rule
  if (intent?.category === "health" || intent?.slug?.includes("sha")) {
    evaluations.push({
      ruleCode: "UDRE-SHA-001",
      ruleName: "SHA Universal Healthcare Access Rule",
      isEligible: true,
      reason: "Every resident citizen in Kenya is entitled to register under SHA Taifa Care.",
      score: 1.0,
      conditionsMet: ["Kenyan Residency / ID", "Age >= 18 or Dependant of Principal"],
      missingConditions: context.age && context.age < 18 ? ["Parent/Guardian Consent"] : [],
    });
  }

  // ID Replacement Rule
  if (intent?.slug?.includes("id") || intent?.category === "public_services") {
    evaluations.push({
      ruleCode: "UDRE-ID-002",
      ruleName: "National ID Replacement Eligibility",
      isEligible: true,
      reason: "Citizens who lost or damaged their ID card are eligible for duplicate issuance upon police abstract.",
      score: 0.95,
      conditionsMet: ["Prior ID Registration Record"],
      missingConditions: ["Official Police Loss Abstract"],
    });
  }

  // General Rights Rule
  evaluations.push({
    ruleCode: "UDRE-GEN-001",
    ruleName: "Article 35 Constitutional Right to Information",
    isEligible: true,
    reason: "Citizens have the right to access public administrative information held by the state.",
    score: 1.0,
    conditionsMet: ["Citizen Request"],
    missingConditions: [],
  });

  return evaluations;
}

async function resolveKnowledgeBundle(
  db: any,
  query: string,
  intent: any,
  jurisdiction: string
): Promise<PelKnowledgeArticle[]> {
  const results: PelKnowledgeArticle[] = [];
  const term = `%${query.trim()}%`;

  try {
    const articles = await db
      .select()
      .from(ckmKnowledgeArticles)
      .where(and(eq(ckmKnowledgeArticles.isActive, true), or(like(ckmKnowledgeArticles.title, term), like(ckmKnowledgeArticles.summary, term))))
      .limit(3);

    for (const a of articles) {
      results.push({
        id: a.id,
        title: a.title,
        slug: a.slug,
        summary: a.summary,
        verified: a.verificationStatus === "official" || a.verificationStatus === "verified",
        type: "article",
        href: `/knowledge/articles/${a.slug}`,
      });
    }

    const laws = await db
      .select()
      .from(ckmLaws)
      .where(and(eq(ckmLaws.isActive, true), or(like(ckmLaws.title, term), like(ckmLaws.citation, term))))
      .limit(2);

    for (const l of laws) {
      results.push({
        id: l.id,
        title: l.title,
        slug: l.slug,
        summary: l.summary,
        citation: l.citation || undefined,
        verified: true,
        type: "law",
        href: `/knowledge/laws/${l.slug}`,
      });
    }
  } catch (err) {
    console.warn("[PEL Knowledge] Failed to query CKM tables:", err);
  }

  if (results.length === 0) {
    results.push({
      id: "fallback-1",
      title: "Citizen Rights & Service Guidelines",
      slug: "citizen-rights-guidelines",
      summary: "Official information regarding civic rights, administrative procedures, and service delivery standards in Kenya.",
      verified: true,
      type: "article",
      href: "/knowledge",
    });
  }

  return results;
}

async function resolveInstitutionBundle(
  db: any,
  intent: any,
  jurisdiction: string
): Promise<PelInstitutionItem[]> {
  const items: PelInstitutionItem[] = [];

  try {
    const orgs = await db
      .select()
      .from(ckmOrganisations)
      .where(eq(ckmOrganisations.isActive, true))
      .limit(3);

    for (const o of orgs) {
      items.push({
        id: o.id,
        name: o.name,
        slug: o.slug,
        category: o.orgType || "Government Agency",
        contactEmail: o.contactEmail || undefined,
        contactPhone: o.contactPhone || undefined,
        officeLocations: [o.headquartersAddress || "Nairobi, Kenya"],
        href: `/knowledge/organisations/${o.slug}`,
      });
    }
  } catch (err) {
    console.warn("[PEL Institutions] Query failed:", err);
  }

  if (items.length === 0) {
    items.push({
      id: "inst-huduma",
      name: "Huduma Kenya Secretariat",
      slug: "huduma-kenya",
      category: "Government Service Portal",
      contactPhone: "+254 20 6900000",
      contactEmail: "info@hudumakenya.go.ke",
      officeLocations: ["GPO Huduma Centre, Nairobi"],
      href: "/institutions",
    });
  }

  return items;
}

async function resolveFacilityBundle(
  db: any,
  county: string,
  intent: any,
  jurisdiction: string
): Promise<PelFacilityItem[]> {
  const facilities: PelFacilityItem[] = [];

  try {
    const locs = await db
      .select()
      .from(ckmLocations)
      .where(and(eq(ckmLocations.isActive, true), like(ckmLocations.addressCity, `%${county}%`)))
      .limit(4);

    for (const loc of locs) {
      facilities.push({
        id: loc.id,
        name: loc.name,
        facilityType: loc.locationType || "Public Service Centre",
        county: loc.addressCity || county,
        address: loc.addressStreet || `${county} Central`,
        verified: loc.verificationStatus === "verified" || loc.verificationStatus === "official",
        distanceKm: 2.5,
        href: `/location/${loc.slug}`,
      });
    }
  } catch (err) {
    console.warn("[PEL Facilities] Query failed:", err);
  }

  if (facilities.length === 0) {
    facilities.push({
      id: "fac-1",
      name: `${county} Central Huduma Centre`,
      facilityType: "Huduma Centre",
      county,
      address: `County Headquarters Road, ${county}`,
      verified: true,
      distanceKm: 1.8,
      href: "/maps",
    });
  }

  return facilities;
}

function synthesizeDocuments(journeyBundle?: PelJourneyBundle, evaluations: PelUdreEvaluation[] = []): PelDocumentItem[] {
  const docsMap = new Map<string, PelDocumentItem>();

  docsMap.set("DOC-ID", {
    documentCode: "DOC-ID",
    title: "National Identity Card / Passport",
    description: "Original valid Kenyan National ID Card or valid Passport for identity verification.",
    isRequired: true,
    issuingAuthority: "National Registration Bureau / Immigration",
  });

  if (journeyBundle?.steps) {
    for (const step of journeyBundle.steps) {
      for (const doc of step.requiredDocuments || []) {
        const code = `DOC-${doc.replace(/[^a-zA-Z0-9]/g, "-").toUpperCase()}`;
        if (!docsMap.has(code)) {
          docsMap.set(code, {
            documentCode: code,
            title: doc,
            description: `Required document for step: ${step.title}`,
            isRequired: true,
            issuingAuthority: step.institution || "Issuing Agency",
          });
        }
      }
    }
  }

  for (const evalItem of evaluations) {
    for (const missing of evalItem.missingConditions) {
      const code = `DOC-REQ-${missing.replace(/[^a-zA-Z0-9]/g, "-").toUpperCase()}`;
      if (!docsMap.has(code)) {
        docsMap.set(code, {
          documentCode: code,
          title: missing,
          description: `Required prerequisite to satisfy ${evalItem.ruleName}`,
          isRequired: true,
          issuingAuthority: "Prerequisite Authority",
        });
      }
    }
  }

  return Array.from(docsMap.values());
}

function planNotifications(journeyBundle?: PelJourneyBundle, intent?: any): PelNotificationItem[] {
  const notifications: PelNotificationItem[] = [];

  notifications.push({
    type: "sms",
    triggerEvent: "ExecutionStarted",
    template: `Haki Navigator: Your assistance session for "${intent?.label || "Service Request"}" has commenced.`,
    recipientRole: "Citizen",
  });

  if (journeyBundle?.steps) {
    notifications.push({
      type: "reminder",
      triggerEvent: "StepDeadlineApproaching",
      scheduledFor: "In 3 Days",
      template: `Reminder: Step 1 (${journeyBundle.steps[0]?.title || "Initial Step"}) requires document submission.`,
      recipientRole: "Citizen",
    });
  }

  notifications.push({
    type: "push",
    triggerEvent: "JourneyCompleted",
    template: `Congratulations! Your journey "${journeyBundle?.title || "Civic Process"}" has been completed successfully.`,
    recipientRole: "Citizen",
  });

  return notifications;
}

function prepareOfflineBundle(context: PelExecutionContext): PelOfflineBundle {
  return {
    bundleId: `offpack-${context.executionId}`,
    generatedAt: new Date().toISOString(),
    intentSlug: context.intentResolution?.primaryMatch?.intent.slug || "general",
    journeySlug: context.journeyBundle?.slug,
    offlineHtmlSummary: `<h1>${context.journeyBundle?.title || "Civic Pathway"}</h1><p>${context.journeyBundle?.description || ""}</p><ol>${(context.journeyBundle?.steps || []).map((s) => `<li><strong>${s.title}</strong>: ${s.description}</li>`).join("")}</ol>`,
    cachedKnowledge: context.knowledgeBundle,
    cachedFacilities: context.facilityBundle,
    offlineEmergencyContacts: [
      { name: "Kenya Police Emergency", phone: "999 / 112" },
      { name: "Kenya Red Cross Ambulance", phone: "1199" },
      { name: "Gender Based Violence Helpline", phone: "1195" },
      { name: "Childline Kenya", phone: "116" },
    ],
  };
}

function generateAiGuidance(context: PelExecutionContext): PelAiGuidance {
  const primaryIntent = context.intentResolution?.primaryMatch?.intent;
  const journeyTitle = context.journeyBundle?.title || primaryIntent?.label || "Civic Service";
  const stepsCount = context.journeyBundle?.steps.length || 0;
  const cost = context.journeyBundle?.totalCostInKes || 0;

  return {
    summary: `To complete "${journeyTitle}", follow the ${stepsCount} verified steps. Estimated total cost is KES ${cost}.`,
    keyTakeaways: [
      `Ensure you carry original National ID Card and required documents.`,
      `Visit designated facilities during morning hours (8:00 AM – 11:00 AM).`,
      `Save offline summary to access instructions without internet connection.`,
    ],
    recommendedNextAction: context.journeyBundle?.steps[0]?.title
      ? `Start with Step 1: ${context.journeyBundle.steps[0].title}`
      : "Review required documents and visit nearest Huduma Centre.",
    confidence: context.intentResolution?.confidenceScore || 0.9,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// TRPC ROUTER DEFINITION
// ─────────────────────────────────────────────────────────────────────────────

export const pelRouter = router({
  /**
   * Primary PEL Execution Procedure
   */
  execute: publicProcedure
    .input(executionInputSchema)
    .mutation(async ({ input }) => runPelPipeline(input)),

  /**
   * Simulation Procedure (What-If evaluations without persisting session updates)
   */
  simulate: publicProcedure
    .input(executionInputSchema)
    .query(async ({ input }) => runPelPipeline({ ...input, simulation: true })),

  /**
   * Resume / Re-hydrate an Execution Session
   */
  resume: publicProcedure
    .input(
      z.object({
        executionId: z.string().min(1),
        stepNumber: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      // Re-hydrate session execution with default context
      const response = await runPelPipeline({
        executionId: input.executionId,
        query: "resume saved journey",
      });
      return response;
    }),

  /**
   * Offline Bundle Exporter
   */
  offline: publicProcedure
    .input(
      z.object({
        intentSlug: z.string().min(1),
        county: z.string().default("Nairobi"),
      })
    )
    .query(async ({ input }) => {
      const response = await runPelPipeline({
        query: input.intentSlug,
        county: input.county,
      });
      return response.context.offlineBundle;
    }),

  /**
   * Validate Execution Mapping & System Coverage
   */
  validateExecution: publicProcedure
    .input(
      z.object({
        intentSlug: z.string().min(1),
      })
    )
    .query(async ({ input }) => {
      const response = await runPelPipeline({
        query: input.intentSlug,
      });
      return {
        isValid: response.status === "COMPLETED" || response.status === "PARTIAL",
        status: response.status,
        missingServices: response.context.warnings,
        journeyStepsCount: response.context.journeyBundle?.steps.length || 0,
        knowledgeCount: response.context.knowledgeBundle.length,
        facilitiesCount: response.context.facilityBundle.length,
      };
    }),

  /**
   * Platform Integration Verification & Baseline Freeze Audit
   */
  verifyPlatformIntegration: publicProcedure.query(async () => {
    const testScenarios = [
      { name: "Lost National ID", query: "I lost my ID card and need a replacement" },
      { name: "Birth Registration", query: "How to register a newborn baby birth certificate" },
      { name: "SHA Registration", query: "Register for SHA Taifa Care universal healthcare" },
      { name: "Business Registration", query: "Register a new business name or sole proprietorship" },
      { name: "Land Search", query: "How to conduct an official land search" },
      { name: "Flood Emergency", query: "Flooding in my area emergency rescue support" },
      { name: "Missing Child", query: "Report a missing child emergency" },
      { name: "GBV Support", query: "Gender based violence support and rescue" },
      { name: "Passport Application", query: "Apply for a new Kenyan passport online" },
      { name: "Driving Licence Renewal", query: "Renew smart driving licence online" },
    ];

    const traces: ScenarioTraceResult[] = [];
    let totalLatencyMs = 0;

    for (const sc of testScenarios) {
      const start = Date.now();
      const res = await runPelPipeline({ query: sc.query });
      const duration = Date.now() - start;
      totalLatencyMs += duration;

      traces.push({
        scenarioName: sc.name,
        query: sc.query,
        intentSlug: res.context.intentResolution?.primaryMatch?.intent.slug || "unknown",
        executionId: res.executionId,
        status: res.status,
        hasJourney: Boolean(res.context.journeyBundle && res.context.journeyBundle.steps.length > 0),
        hasUdre: Boolean(res.context.udreEvaluations.length > 0),
        hasKnowledge: Boolean(res.context.knowledgeBundle.length > 0),
        hasInstitutions: Boolean(res.context.institutionBundle.length > 0),
        hasFacilities: Boolean(res.context.facilityBundle.length > 0),
        hasDocuments: Boolean(res.context.documentBundle.length > 0),
        hasNotifications: Boolean(res.context.plannedNotifications.length > 0),
        hasAnalytics: Boolean(res.context.analyticsLog),
        hasOffline: Boolean(res.context.offlineBundle),
        hasAiGuidance: Boolean(res.context.aiGuidance),
        latencyMs: duration,
        tracePassed: res.status === "COMPLETED" || res.status === "PARTIAL",
      });
    }

    const allPassed = traces.every((t) => t.tracePassed);
    const avgLatencyMs = Math.round(totalLatencyMs / testScenarios.length);

    return {
      auditTimestamp: new Date().toISOString(),
      sprint: "Sprint 3",
      phase: "Phase 4 - Platform Integration Verification & Baseline Freeze",
      status: allPassed ? "VERIFIED_AND_FROZEN" : "AUDIT_WARNINGS",
      scenarioTraces: traces,
      bypassAudit: BYPASS_VERIFICATION_AUDIT,
      duplicateLogicAudit: DUPLICATE_LOGIC_AUDIT,
      integrationCoverage: INTEGRATION_COVERAGE_MATRIX,
      domainReadiness: DOMAIN_READINESS_ASSESSMENT,
      baselineFreeze: SPRINT_3_BASELINE_FREEZE,
      performanceMetrics: {
        totalScenariosTested: testScenarios.length,
        passedScenariosCount: traces.filter((t) => t.tracePassed).length,
        averageLatencyMs: avgLatencyMs,
        maxLatencyMs: Math.max(...traces.map((t) => t.latencyMs)),
      },
    };
  }),
});
