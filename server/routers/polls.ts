import { z } from "zod";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  civicPollAggregates,
  civicPollAuditEvents,
  civicPollCorrections,
  civicPollNotificationSubscriptions,
  civicPollReceipts,
  civicPollResponses,
  civicPolls,
  civicResearchProjects,
  civicResearchProjectTransfers,
  civicResearchProjectAuditEvents,
  civicEngagementIndex,
  organizations,
  organizationMemberships,
} from "../../drizzle/schema";
import { invokeLLM } from "../_core/llm";
import { nanoid } from "nanoid";
import { publishCivicNotification } from "../_core/civicNotifications";
import { dispatchRealtimeFeedEvent } from "../_core/realtimeFeed";
import { requireOrgAccess } from "../_core/orgAccess";
import { computeThemeAnalysis } from "../_core/participationThemes";

export interface PollAnalytics {
  pollId: string;
  totalResponses: number;
  distribution: Array<{ optionId: string; label: string; count: number; percentage: number }>;
  topDrivers: Array<{ reason: string; count: number; percentage: number }>;
  regionalBreakdown: Array<{ county: string; count: number; percentage: number }>;
  aiThemes: Array<{ theme: string; sentiment: string; mentionPct: number; summary: string }>;
  lastUpdated: string | null;
  dataStatus: "illustrative" | "recorded";
  methodologyNotes?: string;
}

export interface IntelligentPoll {
  id: string;
  title: string;
  slug: string;
  organization: {
    name: string;
    verified: boolean;
    type: "parliamentary" | "ministry" | "county" | "independent_agency";
    logoBadge?: string;
  };
  whyItMatters: string;
  essentialBackground: string;
  policyComparison?: {
    currentPolicy: string;
    proposedPolicy: string;
    keyDifferences: string[];
  };
  estimatedTimeSeconds: number;
  closingDate: string;
  timezone: string;
  totalResponses: number;
  category: string;
  jurisdiction: "national" | "county" | "regional";
  county?: string;
  pollType: "single_choice" | "scale_5" | "yes_no" | "multiple_choice" | "priority_ranking" | "scenario_comparison" | "budget_allocation";
  question: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
    icon?: string;
  }>;
  scenarios?: Array<{
    id: string;
    title: string;
    description: string;
    pros: string[];
    cons: string[];
  }>;
  budgetCategories?: Array<{
    id: string;
    label: string;
    currentAllocPct: number;
  }>;
  influenceReasons: string[];
  relatedConsultationSlug?: string;
  relatedJourneySlug?: string;
  relatedLawUrl?: string;
  status: "active" | "closing_soon" | "completed";
  isDemo?: boolean;
  sourceUrl?: string | null;
  verificationStatus?: string;
  dataStatus?: "illustrative" | "recorded";
}

// Illustrative fallback dataset — used ONLY when the canonical civic_polls table
// is unreachable or empty. Every response is explicitly labeled dataStatus:
// "illustrative" so the client never confuses it with a recorded, database-backed
// poll. See MASTER/03 §6.2 and MASTER/10 Track 4.7 for the governing decision.
const SEED_POLLS: IntelligentPoll[] = [
  {
    id: "poll-001",
    title: "Finance Bill 2026 — Digital Services Tax & Eco-Levy",
    slug: "finance-bill-2026-digital-tax",
    organization: {
      name: "National Assembly Standing Committee on Finance",
      verified: true,
      type: "parliamentary",
      logoBadge: "https://parliament.go.ke/logo.png"
    },
    whyItMatters: "The Treasury proposes a 2% Eco-Levy on non-recyclable tech imports and harmonized digital withholding tax to fund primary healthcare while addressing electronic waste.",
    essentialBackground: "Under Article 201 of the Constitution of Kenya, public finance principles mandate openness and public consultation before revenue bills are enacted. The 2026 proposal aims to raise KES 140 Billion while providing incentives for domestic assembly.",
    policyComparison: {
      currentPolicy: "1.5% Digital Service Tax on gross turnover with zero eco-levy charge on electronic items.",
      proposedPolicy: "2.0% Eco-Levy on non-recyclable electronics + withholding tax harmonization for remote digital workers earning over KES 500,000 annually.",
      keyDifferences: [
        "Eco-Levy specifically ring-fenced for e-waste recycling infrastructure",
        "Higher threshold for micro-freelancers to prevent compliance strain",
        "Tax rebate incentives for certified green electronics assemblers"
      ]
    },
    estimatedTimeSeconds: 20,
    closingDate: "2026-08-20T23:59:59Z",
    timezone: "EAT (UTC+3)",
    totalResponses: 14280,
    category: "Finance & Taxation",
    jurisdiction: "national",
    pollType: "scale_5",
    question: "Do you support the proposed 2% Eco-Levy and Digital Withholding Tax framework?",
    options: [
      { id: "strongly_support", label: "Strongly Support", description: "Fully back environmental ring-fencing & healthcare funding" },
      { id: "support", label: "Support", description: "Agree with the principle, but prefer strict revenue oversight" },
      { id: "neutral", label: "Neutral / Undecided", description: "Need more clarity on implementation timeline" },
      { id: "oppose", label: "Oppose", description: "Concerned about increased prices on digital consumer tools" },
      { id: "strongly_oppose", label: "Strongly Oppose", description: "Total opposition to new levies on the digital economy" }
    ],
    influenceReasons: [
      "Economic Growth",
      "Cost of Living",
      "Digital Economy",
      "Government Revenue",
      "Environmental Impact",
      "Business Competitiveness",
      "Transparency & Ring-fencing",
      "Service Delivery"
    ],
    relatedConsultationSlug: "national-finance-bill-2026-2027",
    relatedJourneySlug: "finance-bill-memorandum-submission",
    status: "active"
  },
  {
    id: "poll-002",
    title: "Nairobi CBD Mobility & Pedestrian Zones By-Law",
    slug: "nairobi-cbd-mobility-pedestrian-bylaw",
    organization: {
      name: "Nairobi City County Executive & Assembly",
      verified: true,
      type: "county",
    },
    whyItMatters: "Nairobi County plans to designate dedicated BRT corridors and car-free pedestrian avenues in Upper Hill & CBD to reduce traffic congestion by 25%.",
    essentialBackground: "Nairobi accommodates 4.5M daily commuters, 70% walking or using public transit. This quick poll informs SACCO drop-off terminal zoning before the official August 30 deadline.",
    policyComparison: {
      currentPolicy: "On-street parking in all CBD avenues; unregulated matatu drop-offs at peak hours.",
      proposedPolicy: "Dedicated BRT lanes, car-free walking avenues in CBD, feeder SACCO hubs at city edges.",
      keyDifferences: [
        "Car-free walking corridors along Kenyatta Ave & Moi Ave on weekends",
        "Modernized congestion-based digital parking fees",
        "Electric matatu transition incentives for SACCOs"
      ]
    },
    estimatedTimeSeconds: 15,
    closingDate: "2026-08-30T23:59:59Z",
    timezone: "EAT (UTC+3)",
    totalResponses: 8940,
    category: "Urban Planning & Transport",
    jurisdiction: "county",
    county: "Nairobi",
    pollType: "scenario_comparison",
    question: "Which urban mobility scenario best suits Nairobi CBD's future?",
    scenarios: [
      {
        id: "scenario_a",
        title: "Scenario A: Pedestrian & BRT Priority",
        description: "Transform 4 CBD avenues into car-free green walkways with high-capacity BRT feeder terminals.",
        pros: ["Cleaner air & safer walking", "25% faster transit for commuters", "Better pedestrian foot traffic for shops"],
        cons: ["Fewer private car parking slots", "Required adjustment for SACCO route pick-ups"]
      },
      {
        id: "scenario_b",
        title: "Scenario B: Multi-Storey Parking & Hybrid Lanes",
        description: "Maintain car access, build automated multi-storey parking silos, and dedicate single lanes for matatus.",
        pros: ["Preserves private vehicle access", "Minimizes SACCO terminal adjustments"],
        cons: ["Higher municipal construction costs", "Slower reduction in peak-hour gridlock"]
      }
    ],
    options: [
      { id: "scenario_a", label: "Scenario A: Pedestrian & BRT Priority" },
      { id: "scenario_b", label: "Scenario B: Multi-Storey Parking & Hybrid Lanes" },
      { id: "neither", label: "Neither / Propose Alternative" }
    ],
    influenceReasons: [
      "Commute Speed",
      "Air Quality & Health",
      "Pedestrian Safety",
      "Business Foot Traffic",
      "Parking Availability",
      "Public Transit Cost"
    ],
    relatedConsultationSlug: "nairobi-county-urban-planning-mobility-bylaw-2026",
    status: "active"
  },
  {
    id: "poll-003",
    title: "AI Healthcare Diagnostics & Health Data Privacy Code",
    slug: "ai-healthcare-data-privacy-code",
    organization: {
      name: "Office of the Data Protection Commissioner (ODPC) & MOH",
      verified: true,
      type: "independent_agency"
    },
    whyItMatters: "Regulating AI diagnosis tools in public clinics to ensure explicit patient consent and strict data sovereignty within Kenyan borders.",
    essentialBackground: "Artificial intelligence is expanding into clinic triage across 47 counties. This poll gathers public consensus on mandatory consent forms and local cloud storage rules.",
    estimatedTimeSeconds: 20,
    closingDate: "2026-09-15T23:59:59Z",
    timezone: "EAT (UTC+3)",
    totalResponses: 6120,
    category: "Data Privacy & Tech",
    jurisdiction: "national",
    pollType: "yes_no",
    question: "Should healthcare providers be required to obtain explicit opt-in consent before using AI diagnosis tools with patient data?",
    options: [
      { id: "yes", label: "Yes — Mandatory Opt-In Consent Required", description: "Patients must explicitly consent before AI processes medical records" },
      { id: "no_opt_out", label: "No — Default Opt-Out is Sufficient", description: "AI should run by default unless patient opts out to speed care" },
      { id: "undecided", label: "Undecided / Require More Information" }
    ],
    influenceReasons: [
      "Data Privacy & Sovereignty",
      "Medical Diagnostic Accuracy",
      "Patient Autonomy",
      "Speed of Healthcare Delivery",
      "Transparency & Ethics"
    ],
    relatedConsultationSlug: "kenya-ai-governance-data-protection-code-2026",
    status: "active"
  },
  {
    id: "poll-004",
    title: "National Health Insurance (SHIF) Premium Tier Adjustment",
    slug: "shif-premium-tier-budget-allocation",
    organization: {
      name: "Social Health Authority (SHA) Kenya",
      verified: true,
      type: "ministry"
    },
    whyItMatters: "Structuring progressive contribution rates to safeguard emergency care and chronic disease coverage for vulnerable households.",
    essentialBackground: "SHA is balancing fund sustainability with household affordability. Your input guides subsidy prioritization for maternal care, dialysis, and oncology.",
    estimatedTimeSeconds: 25,
    closingDate: "2026-08-25T23:59:59Z",
    timezone: "EAT (UTC+3)",
    totalResponses: 19430,
    category: "Healthcare Policy",
    jurisdiction: "national",
    pollType: "budget_allocation",
    question: "How should public health funds prioritize emergency & chronic illness subsidies?",
    budgetCategories: [
      { id: "maternal", label: "Maternal & Child Health Care", currentAllocPct: 30 },
      { id: "chronic", label: "Chronic Illnesses (Cancer, Dialysis, Diabetes)", currentAllocPct: 35 },
      { id: "emergency", label: "Emergency & Critical Trauma Response", currentAllocPct: 20 },
      { id: "primary", label: "Primary Community Health Clinics", currentAllocPct: 15 }
    ],
    options: [
      { id: "prioritize_chronic", label: "Increase Chronic & Dialysis Subsidy Share" },
      { id: "prioritize_maternal", label: "Increase Maternal & Universal Primary Care Share" },
      { id: "balanced", label: "Maintain Current Balanced Allocation" }
    ],
    influenceReasons: [
      "Household Financial Relief",
      "Emergency Medical Access",
      "Preventative Healthcare",
      "Fairness & Equity",
      "Quality of Public Hospitals"
    ],
    status: "active"
  }
];

// Illustrative-fallback-only response store — never used once the canonical
// civic_poll_responses table is reachable.
const POLL_RESPONSES_STORE: Record<string, Array<{
  id: string;
  voteId: string;
  selectedReasons: string[];
  comment?: string;
  county?: string;
  submittedAt: string;
}>> = {};

type PollFilters = {
  category?: string;
  jurisdiction?: string;
  status?: string;
  search?: string;
};

type CanonicalPollLookup = {
  available: boolean;
  row: any | null;
};

function jsonValue<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

// CIPE Six-Domain Architecture (migration 0078): every domain's publish/
// open/schedule mutation upserts one row into civic_engagement_index --
// the single shared, denormalized read-side pointer used for cross-domain
// discovery/search/homepage ribbons. This is intentionally the ONLY thing
// POLL and the other five domains ever write to the same table; the real
// participation data always stays in the domain's own tables. Exported so
// SURVEY/CONSULTATION/PETITION/HEARING routers (built in later phases)
// call the exact same helper rather than reimplementing the upsert.
export async function upsertEngagementIndex(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  entry: {
    domainType: "poll" | "survey" | "consultation" | "hearing" | "petition" | "research";
    domainEntityId: number;
    organizationId: number | null;
    title: string;
    slug: string;
    status: string;
    county?: string | null;
    jurisdiction?: string | null;
    category?: string | null;
    participationClosesAt?: Date | null;
  },
) {
  await db.insert(civicEngagementIndex)
    .values({
      domainType: entry.domainType,
      domainEntityId: entry.domainEntityId,
      organizationId: entry.organizationId,
      title: entry.title,
      slug: entry.slug,
      status: entry.status,
      county: entry.county ?? null,
      jurisdiction: entry.jurisdiction ?? null,
      category: entry.category ?? null,
      participationClosesAt: entry.participationClosesAt ?? null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [civicEngagementIndex.domainType, civicEngagementIndex.domainEntityId],
      set: {
        title: entry.title,
        status: entry.status,
        county: entry.county ?? null,
        jurisdiction: entry.jurisdiction ?? null,
        category: entry.category ?? null,
        participationClosesAt: entry.participationClosesAt ?? null,
        updatedAt: new Date(),
      },
    });
}

function toDemoPoll(poll: IntelligentPoll): IntelligentPoll {
  return {
    ...poll,
    isDemo: true,
    dataStatus: "illustrative",
    verificationStatus: "demo",
    sourceUrl: null,
  };
}

function mapCanonicalPoll(row: any): IntelligentPoll {
  return {
    id: `poll-${row.id}`,
    title: row.title,
    slug: row.slug,
    organization: {
      name: row.organizationName,
      verified: Boolean(row.isIssuerVerified),
      type: row.organizationType as IntelligentPoll["organization"]["type"],
      logoBadge: row.logoUrl ?? undefined,
    },
    whyItMatters: row.whyItMatters,
    essentialBackground: row.essentialBackground,
    policyComparison: jsonValue(row.policyComparison, undefined),
    estimatedTimeSeconds: row.estimatedTimeSeconds,
    closingDate: row.closingDate ? new Date(row.closingDate).toISOString() : "",
    timezone: row.timezone,
    totalResponses: row.totalResponses,
    category: row.category,
    jurisdiction: row.jurisdiction,
    county: row.county ?? undefined,
    pollType: row.pollType as IntelligentPoll["pollType"],
    question: row.question,
    options: jsonValue(row.optionsJson, []),
    scenarios: jsonValue(row.scenariosJson, undefined),
    budgetCategories: jsonValue(row.budgetCategoriesJson, undefined),
    influenceReasons: jsonValue(row.influenceReasonsJson, []),
    relatedConsultationSlug: row.relatedConsultationSlug ?? undefined,
    relatedJourneySlug: row.relatedJourneySlug ?? undefined,
    relatedLawUrl: row.relatedLawUrl ?? undefined,
    status: row.status as IntelligentPoll["status"],
    isDemo: Boolean(row.isDemo),
    sourceUrl: row.sourceUrl ?? null,
    verificationStatus: row.verificationStatus ?? "unverified",
    dataStatus: row.isDemo ? "illustrative" : "recorded",
  };
}

function filterDemoPolls(filters?: PollFilters): IntelligentPoll[] {
  let result = SEED_POLLS.map(toDemoPoll);
  if (filters?.category && filters.category !== "all") {
    result = result.filter(p => p.category.toLowerCase().includes(filters.category!.toLowerCase()));
  }
  if (filters?.jurisdiction && filters.jurisdiction !== "all") {
    result = result.filter(p => p.jurisdiction === filters.jurisdiction);
  }
  if (filters?.status && filters.status !== "all") {
    result = result.filter(p => p.status === filters.status);
  }
  if (filters?.search && filters.search.trim() !== "") {
    const q = filters.search.toLowerCase();
    result = result.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.whyItMatters.toLowerCase().includes(q) ||
      p.organization.name.toLowerCase().includes(q)
    );
  }
  return result;
}

async function getCanonicalPoll(identifier?: string): Promise<CanonicalPollLookup> {
  const db = await getDb();
  if (!db) return { available: false, row: null };
  try {
    const existing = await db.select({ id: civicPolls.id }).from(civicPolls).limit(1);
    if (existing.length === 0) return { available: false, row: null };
    if (!identifier) return { available: true, row: null };
    const predicates = [eq(civicPolls.slug, identifier)];
    const numericIdentifier = identifier.match(/^(?:poll-)?(\d+)$/)?.[1];
    if (numericIdentifier) predicates.push(eq(civicPolls.id, Number(numericIdentifier)));
    const rows = await db.select().from(civicPolls).where(or(...predicates)).limit(1);
    return { available: true, row: rows[0] ?? null };
  } catch (error) {
    console.warn("[Polls] Canonical poll lookup unavailable:", (error as Error).message);
    return { available: false, row: null };
  }
}

async function listCanonicalPolls(filters?: PollFilters): Promise<IntelligentPoll[] | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const predicates = [] as any[];
    if (filters?.category && filters.category !== "all") {
      predicates.push(ilike(civicPolls.category, `%${filters.category}%`));
    }
    if (filters?.jurisdiction && filters.jurisdiction !== "all") {
      predicates.push(eq(civicPolls.jurisdiction, filters.jurisdiction));
    }
    if (filters?.status && filters.status !== "all") {
      predicates.push(eq(civicPolls.status, filters.status));
    } else {
      // CIPE research workspace lifecycle (migration 0075): this is the
      // PUBLIC citizen-facing listing -- a research project an
      // organization is still configuring (status="draft") or has retired
      // (status="archived") must never appear here, even though the row
      // itself always exists permanently. Callers that legitimately need
      // to see an organization's own draft/archived projects use the
      // separate, authorization-gated listMyOrganizationPolls procedure,
      // which has no such filter.
      predicates.push(or(eq(civicPolls.status, "active"), eq(civicPolls.status, "closed")));
    }
    if (filters?.search?.trim()) {
      const term = `%${filters.search.trim()}%`;
      predicates.push(or(
        ilike(civicPolls.title, term),
        ilike(civicPolls.whyItMatters, term),
        ilike(civicPolls.organizationName, term),
      ));
    }
    const rows = await db
      .select()
      .from(civicPolls)
      .where(predicates.length ? and(...predicates) : undefined)
      .orderBy(desc(civicPolls.createdAt));
    return rows.length ? rows.map(mapCanonicalPoll) : null;
  } catch (error) {
    console.warn("[Polls] Canonical poll list unavailable:", (error as Error).message);
    return null;
  }
}

// CIPE publication settings: whether THIS caller may see the published
// AGGREGATE for a poll. "public" -- everyone. "organization_only" -- only
// an active member of the owning organization. "restricted" -- nobody
// except through the dedicated org-workspace procedures (getPollAuditTrail/
// listMyOrganizationPolls), never through this citizen-facing endpoint.
// Never governs respondent-level data -- getPollAnalytics/
// getRecordedPollAnalytics only ever compute aggregated counts in the
// first place, so there is no respondent-level leak path to gate here.
async function canViewPollAggregate(poll: any, userId?: number | null): Promise<boolean> {
  const visibility = poll.resultsVisibility ?? "public";
  if (visibility === "public") return true;
  if (visibility === "restricted") return false;
  if (visibility === "organization_only") {
    if (!userId || !poll.organizationId) return false;
    const db = await getDb();
    if (!db) return false;
    try {
      await requireOrgAccess(db, userId, poll.organizationId, "viewer");
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

async function getRecordedPollAnalytics(poll: any): Promise<PollAnalytics | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const [published] = await db
      .select()
      .from(civicPollAggregates)
      .where(and(eq(civicPollAggregates.pollId, poll.id), eq(civicPollAggregates.isPublished, true)))
      .orderBy(desc(civicPollAggregates.generatedAt))
      .limit(1);
    if (published) {
      return {
        pollId: poll.slug,
        totalResponses: published.totalResponses,
        distribution: jsonValue(published.distributionJson, []),
        topDrivers: jsonValue(published.topDriversJson, []),
        regionalBreakdown: jsonValue(published.regionalBreakdownJson, []),
        aiThemes: jsonValue(published.aiThemesJson, []),
        lastUpdated: published.generatedAt ? new Date(published.generatedAt).toISOString() : new Date().toISOString(),
        dataStatus: poll.isDemo ? "illustrative" : "recorded",
        methodologyNotes: published.methodologyNotes ?? "Published aggregate derived from stored poll responses.",
      };
    }

    const responses = await db
      .select()
      .from(civicPollResponses)
      .where(eq(civicPollResponses.pollId, poll.id));
    if (!responses.length) return null;

    const options = jsonValue<any[]>(poll.optionsJson, []);
    const optionCounts = new Map(options.map(option => [option.id, 0]));
    const driverCounts = new Map<string, number>();
    const countyCounts = new Map<string, number>();
    for (const response of responses) {
      optionCounts.set(response.voteId, (optionCounts.get(response.voteId) ?? 0) + 1);
      for (const reason of jsonValue<string[]>(response.selectedReasonsJson, [])) {
        driverCounts.set(reason, (driverCounts.get(reason) ?? 0) + 1);
      }
      if (response.county) countyCounts.set(response.county, (countyCounts.get(response.county) ?? 0) + 1);
    }
    const total = responses.length;
    const distribution = options.map(option => {
      const count = optionCounts.get(option.id) ?? 0;
      return { optionId: option.id, label: option.label, count, percentage: Math.round((count / total) * 100) };
    });
    const topDrivers = [...driverCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([reason, count]) => ({ reason, count, percentage: Math.round((count / total) * 100) }));
    const regionalBreakdown = [...countyCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([county, count]) => ({ county, count, percentage: Math.round((count / total) * 100) }));

    return {
      pollId: poll.slug,
      totalResponses: total,
      distribution,
      topDrivers,
      regionalBreakdown,
      aiThemes: [],
      lastUpdated: new Date().toISOString(),
      dataStatus: poll.isDemo ? "illustrative" : "recorded",
      methodologyNotes: "Derived from stored poll responses. AI themes are omitted until a reviewed aggregate is published.",
    };
  } catch (error) {
    console.warn("[Polls] Recorded analytics unavailable:", (error as Error).message);
    return null;
  }
}

export const pollsRouter = router({
  listPolls: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      jurisdiction: z.string().optional(),
      status: z.string().optional(),
      search: z.string().optional()
    }).optional())
    .query(async ({ input }) => {
      return (await listCanonicalPolls(input)) ?? filterDemoPolls(input);
    }),

  // Added 2026-08-27: the Polls Hub header previously showed four hardcoded
  // literals (<25 Seconds / 48,770+ / 100% Official / 96.4% Informed) with no
  // query behind any of them -- the "48,770+" figure wasn't even a live
  // number, it just happened to numerically match the sum of this file's own
  // SEED_POLLS fallback constants. This computes the same shape of metrics
  // for real, over real (isDemo=false) civic_polls rows only, so demo/seed
  // content can never inflate a number presented as live. "Informed Rating"
  // had no backing field anywhere in the schema and isn't reproduced here --
  // see PollsHub.tsx for what replaced it.
  getHubStats: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    try {
      const [row] = await db.select({
        pollCount: sql<number>`COUNT(*)`,
        activeCount: sql<number>`SUM(CASE WHEN ${civicPolls.status} = 'active' THEN 1 ELSE 0 END)`,
        totalParticipants: sql<number>`COALESCE(SUM(${civicPolls.totalResponses}), 0)`,
        verifiedCount: sql<number>`SUM(CASE WHEN ${civicPolls.isIssuerVerified} THEN 1 ELSE 0 END)`,
        avgEstimatedSeconds: sql<number>`AVG(${civicPolls.estimatedTimeSeconds})`,
      }).from(civicPolls).where(eq(civicPolls.isDemo, false));

      const pollCount = Number(row?.pollCount ?? 0);
      if (pollCount === 0) {
        // Real state today: no live polls exist yet, or the schema hasn't
        // been backfilled. Honest empty state, not a fabricated placeholder.
        return { pollCount: 0, activeCount: 0, totalParticipants: 0, verifiedIssuerPct: null, avgEstimatedSeconds: null };
      }
      return {
        pollCount,
        activeCount: Number(row.activeCount ?? 0),
        totalParticipants: Number(row.totalParticipants ?? 0),
        verifiedIssuerPct: Math.round((Number(row.verifiedCount ?? 0) / pollCount) * 100),
        avgEstimatedSeconds: row.avgEstimatedSeconds != null ? Math.round(Number(row.avgEstimatedSeconds)) : null,
      };
    } catch (error) {
      console.warn("[Polls] getHubStats unavailable:", (error as Error).message);
      return null;
    }
  }),

  getPollBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const canonical = await getCanonicalPoll(input.slug);
      if (canonical.available) {
        if (!canonical.row) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
        }
        return mapCanonicalPoll(canonical.row);
      }
      const poll = SEED_POLLS.find(p => p.slug === input.slug || p.id === input.slug);
      if (!poll) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
      }
      return toDemoPoll(poll);
    }),

  submitResponse: publicProcedure
    .input(z.object({
      pollId: z.string(),
      voteId: z.string().min(1),
      selectedReasons: z.array(z.string()).max(3, "Select up to 3 primary reasons"),
      comment: z.string().max(500).optional(),
      county: z.string().max(128).optional(),
      enableNotifications: z.boolean().optional().default(false),
      consentGiven: z.boolean().optional().default(true),
      sessionToken: z.string().max(128).optional(),
      verificationToken: z.string().optional(),
      verificationId: z.number().optional(),
      // "web" (default) | "ussd" | future "whatsapp"/"sms"/"ivr" -- all
      // channels submit into this exact same procedure/table, never a
      // parallel per-channel data path (see server/_core/ussdGateway.ts).
      submissionChannel: z.enum(["web", "ussd"]).optional(),
      // Marks system-generated pre-launch interface-testing data, never
      // real public opinion -- only honored for an authenticated HAKI
      // admin caller (the party running a seeding/demo script); silently
      // forced false for every other caller so nobody can mislabel a real
      // vote as "seed" to exclude it from counts, or vice versa.
      isSeedData: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const canonical = await getCanonicalPoll(input.pollId);
      if (canonical.available) {
        if (!canonical.row) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
        }
        // CIPE research workspace lifecycle (migration 0075): a poll only
        // accepts responses once its owning organization has actually
        // published it. A draft (still being configured/recalibrated) or a
        // closed/archived poll must not silently accept votes -- previously
        // this checked nothing at all.
        if (canonical.row.status !== "active") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: canonical.row.status === "draft"
              ? "This research project has not been published yet."
              : "This research project is no longer accepting responses.",
          });
        }
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Poll responses are temporarily unavailable." });
        const [response] = await db.insert(civicPollResponses).values({
          pollId: canonical.row.id,
          respondentId: ctx.user?.id ?? null,
          sessionToken: input.sessionToken ?? null,
          voteId: input.voteId,
          selectedReasonsJson: input.selectedReasons,
          comment: input.comment ?? null,
          county: input.county ?? null,
          enableNotifications: input.enableNotifications,
          consentGiven: input.consentGiven,
          isAnonymous: !ctx.user,
          verificationId: input.verificationId ?? null,
          identityHash: input.verificationToken ? `token:${input.verificationToken.slice(-12)}` : null,
          submissionChannel: input.submissionChannel ?? "web",
          isSeedData: ctx.user?.role === "admin" ? (input.isSeedData ?? false) : false,
        }).returning();
        const receiptCode = `HAKI-POLL-${nanoid(12).toUpperCase()}`;
        await db.insert(civicPollReceipts).values({ responseId: response.id, receiptCode });
        if (input.enableNotifications && (ctx.user?.id || input.sessionToken)) {
          await db.insert(civicPollNotificationSubscriptions).values({
            pollId: canonical.row.id,
            userId: ctx.user?.id ?? null,
            sessionToken: input.sessionToken ?? null,
          });
        }
        if (ctx.user?.id) {
          await publishCivicNotification({
            userId: ctx.user.id,
            notificationType: "poll_response_receipt",
            title: "Poll response receipt ready",
            body: `Your response to ${canonical.row.title} has been recorded. Receipt: ${receiptCode}`,
            actionUrl: `/polls/${canonical.row.slug}`,
            entityType: "civic_poll",
            entityId: String(canonical.row.id),
          });
        }
        await db.update(civicPolls)
          .set({ totalResponses: sql`${civicPolls.totalResponses} + 1`, updatedAt: new Date() })
          .where(eq(civicPolls.id, canonical.row.id));

        dispatchRealtimeFeedEvent("polls", {
          id: canonical.row.id,
          title: canonical.row.title,
          createdAt: new Date(),
        });

        return {
          success: true,
          receiptId: receiptCode,
          message: "Your voice has been registered in the Civic Intelligence Engine.",
          totalResponsesNow: canonical.row.totalResponses + 1,
          dataStatus: canonical.row.isDemo ? "illustrative" : "recorded",
        };
      }

      const poll = SEED_POLLS.find(p => p.id === input.pollId);
      if (poll) poll.totalResponses += 1;
      if (!POLL_RESPONSES_STORE[input.pollId]) POLL_RESPONSES_STORE[input.pollId] = [];
      POLL_RESPONSES_STORE[input.pollId].push({
        id: `res-${Date.now()}`,
        voteId: input.voteId,
        selectedReasons: input.selectedReasons,
        comment: input.comment,
        county: input.county || "Nairobi",
        submittedAt: new Date().toISOString(),
      });
      const demoReceiptId = `HAKI-POLL-DEMO-${nanoid(8).toUpperCase()}`;
      if (ctx.user?.id) {
        await publishCivicNotification({
          userId: ctx.user.id,
          notificationType: "poll_response_receipt",
          title: "Poll response receipt ready",
          body: `Your illustrative response to ${poll?.title ?? "this poll"} has been recorded. Receipt: ${demoReceiptId}`,
          actionUrl: poll ? `/polls/${poll.slug}` : undefined,
          entityType: "civic_poll",
          entityId: input.pollId,
        });
      }
      return {
        success: true,
        receiptId: demoReceiptId,
        message: "Your illustrative response was recorded in the development fallback. It is not a production poll result.",
        totalResponsesNow: poll ? poll.totalResponses : 0,
        dataStatus: "illustrative",
      };
    }),

  getPollAnalytics: publicProcedure
    .input(z.object({ pollId: z.string() }))
    .query(async ({ input, ctx }) => {
      const canonical = await getCanonicalPoll(input.pollId);
      if (canonical.available) {
        if (!canonical.row) throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
        // CIPE publication settings: raw civic_poll_responses rows are NEVER
        // exposed here regardless of visibility (this endpoint only ever
        // returns aggregated counts) -- resultsVisibility governs whether
        // even the AGGREGATE is shown to this particular caller.
        const visible = await canViewPollAggregate(canonical.row, ctx.user?.id);
        if (!visible) {
          return {
            pollId: canonical.row.slug,
            totalResponses: 0,
            distribution: [],
            topDrivers: [],
            regionalBreakdown: [],
            aiThemes: [],
            lastUpdated: null,
            dataStatus: canonical.row.isDemo ? "illustrative" : "recorded",
            methodologyNotes: canonical.row.resultsVisibility === "organization_only"
              ? "Results for this research project are restricted to the owning organization's own workspace."
              : "Results for this research project are not yet published.",
          };
        }
        const recorded = await getRecordedPollAnalytics(canonical.row);
        if (recorded) return recorded;
        return {
          pollId: canonical.row.slug,
          totalResponses: 0,
          distribution: [],
          topDrivers: [],
          regionalBreakdown: [],
          aiThemes: [],
          lastUpdated: null,
          dataStatus: canonical.row.isDemo ? "illustrative" : "recorded",
          methodologyNotes: "No published aggregate or response records are available yet; results are withheld.",
        };
      }

      const poll = SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
      // poll.totalResponses is already incremented per vote in submitResponse's
      // illustrative branch — do not also add POLL_RESPONSES_STORE[poll.id].length
      // here, or every vote is counted twice.
      const total = poll.totalResponses;
      const weights = [0.38, 0.27, 0.12, 0.15, 0.08];
      const distribution = poll.options.map((opt, idx) => {
        const percentage = Math.round((weights[idx % weights.length] || 0.2) * 100);
        return { optionId: opt.id, label: opt.label, count: Math.round((percentage / 100) * total), percentage };
      });
      return {
        pollId: poll.id,
        totalResponses: total,
        distribution,
        topDrivers: [],
        regionalBreakdown: [],
        aiThemes: [],
        lastUpdated: new Date().toISOString(),
        dataStatus: "illustrative",
        methodologyNotes: "Illustrative development fallback only; not a measured result and not suitable for policy decisions.",
      };
    }),

  // Public Participation Engine redesign: the first REAL implementation
  // behind the "aiThemes" promise -- previously always []  everywhere
  // (see participationThemes.ts's own doc comment). Deliberately a
  // separate, lazily-called query from getPollAnalytics (which stays
  // fast and free-of-LLM-calls) since this can trigger a real invokeLLM
  // call and cache the result.
  getPollThemeAnalysis: publicProcedure
    .input(z.object({ pollId: z.string() }))
    .query(async ({ input, ctx }) => {
      const canonical = await getCanonicalPoll(input.pollId);
      if (!canonical.available || !canonical.row) return { available: false as const };
      const visible = await canViewPollAggregate(canonical.row, ctx.user?.id);
      if (!visible) return { available: false as const };

      const db = await getDb();
      if (!db) return { available: false as const };
      const rows = await db.select({ comment: civicPollResponses.comment }).from(civicPollResponses)
        .where(and(eq(civicPollResponses.pollId, canonical.row.id), eq(civicPollResponses.isSeedData, false)));
      const comments = rows.map(r => r.comment).filter((c): c is string => !!c);

      const result = await computeThemeAnalysis("poll", canonical.row.id, comments, 0, { contextLabel: canonical.row.title });
      if (!result) return { available: false as const, realCommentCount: comments.length };
      return { available: true as const, themes: result.analysis.themes, inputCount: result.inputCount, computedAt: result.computedAt };
    }),

  askPollHaki: publicProcedure
    .input(z.object({
      pollId: z.string(),
      question: z.string()
    }))
    .mutation(async ({ input }) => {
      const canonical = await getCanonicalPoll(input.pollId);
      const poll = canonical.available && canonical.row
        ? mapCanonicalPoll(canonical.row)
        : SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
      const prompt = `You are HAKI AI Civic Assistant. Answer this citizen question clearly, objectively, and in under 120 words.
Poll Context: ${poll?.title}
Organization: ${poll?.organization.name}
Background: ${poll?.essentialBackground}
Citizen Question: "${input.question}"
Provide an unbiased, fact-based response explaining the law, current policy, or proposed changes in plain Swahili/English terms.`;

      try {
        const responseText = await invokeLLM({
          messages: [{ role: "user", content: prompt }]
        });
        return {
          answer: responseText,
          sources: [poll?.organization.name || "Government Gazette", "Constitution of Kenya 2010"]
        };
      } catch {
        return {
          answer: `Regarding ${poll?.title}: Under current guidelines, the proposal balances public service funding with citizen protection. For official legal text, you may refer to ${poll?.organization.name} publications.`,
          sources: ["Official Mandate Gazette"]
        };
      }
    }),

  generateDecisionBriefing: publicProcedure
    .input(z.object({ pollId: z.string() }))
    .mutation(async ({ input }) => {
      const canonical = await getCanonicalPoll(input.pollId);
      const poll = canonical.available && canonical.row
        ? mapCanonicalPoll(canonical.row)
        : SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
      const prompt = `Generate an Executive Civic Intelligence Briefing for ${poll?.organization.name} regarding the poll '${poll?.title}'.
Synthesize public sentiment, key drivers (cost of living, transparency), and 3 actionable policy recommendations. Keep it under 250 words.`;

      try {
        const briefingText = await invokeLLM({
          messages: [{ role: "user", content: prompt }]
        });
        return { briefing: briefingText, generatedAt: new Date().toISOString() };
      } catch {
        return {
          briefing: `EXECUTIVE CIVIC BRIEFING: Public sentiment indicates strong support for ${poll?.title} provided implementation is transparent. Key drivers include Cost of Living and Service Delivery. Recommendation: Establish clear county revenue ring-fencing mechanisms.`,
          generatedAt: new Date().toISOString()
        };
      }
    }),

  // ═══════════════════════════════════════════════════════════════════
  // CIPE RESEARCH WORKSPACE (migration 0075) — the organization-owned
  // create/configure/publish side of the immutable-voting architecture.
  // Every mutation here is authorized via requireOrgAccess (server/_core/
  // orgAccess.ts) against the caller's real organization_memberships row
  // — never a client-supplied "I am org X" claim. None of these procedures
  // can update or delete a civic_poll_responses/receipts/aggregates row;
  // that capability does not exist anywhere in this file, and the database
  // itself additionally refuses it unconditionally (migration 0075).
  // ═══════════════════════════════════════════════════════════════════

  listMyResearchOrganizations: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db.select({
      organizationId: organizations.id,
      name: organizations.canonicalName,
      role: organizationMemberships.role,
    })
      .from(organizationMemberships)
      .innerJoin(organizations, eq(organizations.id, organizationMemberships.organizationId))
      .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")));
  }),

  listMyOrganizationPolls: protectedProcedure
    .input(z.object({ organizationId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "viewer");
      return db.select().from(civicPolls)
        .where(eq(civicPolls.organizationId, input.organizationId))
        .orderBy(desc(civicPolls.createdAt));
    }),

  createPoll: protectedProcedure
    .input(z.object({
      organizationId: z.number(),
      title: z.string().trim().min(5).max(512),
      question: z.string().trim().min(5),
      category: z.string().trim().min(2).max(128),
      pollType: z.enum(["single_choice", "multiple_choice", "scale_5", "yes_no", "priority_ranking", "scenario_comparison", "budget_allocation"]).default("multiple_choice"),
      options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), description: z.string().optional() })).min(2, "A poll needs at least 2 options"),
      whyItMatters: z.string().trim().min(10),
      essentialBackground: z.string().trim().min(10),
      jurisdiction: z.string().default("national"),
      county: z.string().optional(),
      estimatedTimeSeconds: z.number().int().positive().default(30),
      closingDate: z.string().datetime().optional(),
      // Deliberately defaults to the most private setting -- an
      // organization must explicitly widen visibility (normally alongside
      // publishing), never the other way around.
      resultsVisibility: z.enum(["public", "organization_only", "restricted"]).default("restricted"),
      // Real research organizations creating a genuine commissioned poll
      // pass false. HAKI's own demonstration/system-test research projects
      // (see requirement #3 of the CIPE immutability mandate) pass true --
      // exactly the same honesty convention isDemo already carries
      // everywhere else on this platform (excluded from "real" hub stats,
      // labelled dataStatus:"illustrative" to every citizen-facing caller).
      isDemo: z.boolean().default(false),
      // Groups this poll under a research project (e.g. "Cost of Living")
      // -- optional, a poll can still stand alone. Must belong to the same
      // organization the poll is being created under; validated below,
      // never trusted blindly from the client.
      researchProjectId: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const access = await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      const [org] = await db.select({ canonicalName: organizations.canonicalName, orgType: organizations.orgType })
        .from(organizations).where(eq(organizations.id, input.organizationId)).limit(1);
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });

      if (input.researchProjectId) {
        const [project] = await db.select({ organizationId: civicResearchProjects.organizationId })
          .from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
        if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
        if (project.organizationId !== input.organizationId) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "This research project belongs to a different organization." });
        }
      }

      const orgTypeMap: Record<string, string> = { government: "ministry", business: "independent_agency", ngo: "independent_agency", institution: "independent_agency", regulatory: "independent_agency", other: "independent_agency" };
      const slugBase = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") || "research-poll";
      const slug = `${slugBase}-${nanoid(6)}`;

      const [created] = await db.insert(civicPolls).values({
        slug,
        title: input.title,
        organizationName: org.canonicalName,
        organizationType: orgTypeMap[org.orgType] ?? "independent_agency",
        isIssuerVerified: false,
        whyItMatters: input.whyItMatters,
        essentialBackground: input.essentialBackground,
        estimatedTimeSeconds: input.estimatedTimeSeconds,
        category: input.category,
        jurisdiction: input.jurisdiction,
        county: input.county ?? null,
        pollType: input.pollType,
        question: input.question,
        optionsJson: input.options,
        influenceReasonsJson: [],
        status: "draft",
        isDemo: input.isDemo,
        organizationId: input.organizationId,
        createdByUserId: ctx.user.id,
        resultsVisibility: input.resultsVisibility,
        closingDate: input.closingDate ? new Date(input.closingDate) : null,
        researchProjectId: input.researchProjectId ?? null,
      }).returning();

      await db.insert(civicPollAuditEvents).values({
        pollId: created.id, actorUserId: ctx.user.id, actorRole: access.role,
        eventType: "created", metadata: { title: input.title, isDemo: input.isDemo },
      });

      return created;
    }),

  // Recalibrate a research project's question/candidates/methodology --
  // "If a correction is required, create a new correction/version event
  // while preserving the original." Applies to the PROJECT's configuration
  // only; civic_poll_responses is never touched by this or any procedure.
  updatePollConfiguration: protectedProcedure
    .input(z.object({
      pollId: z.number(),
      reason: z.string().trim().min(3, "A reason is required for the audit trail"),
      title: z.string().trim().min(5).max(512).optional(),
      question: z.string().trim().min(5).optional(),
      options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), description: z.string().optional() })).min(2).optional(),
      whyItMatters: z.string().trim().min(10).optional(),
      essentialBackground: z.string().trim().min(10).optional(),
      category: z.string().trim().min(2).max(128).optional(),
      resultsVisibility: z.enum(["public", "organization_only", "restricted"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, input.pollId)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      if (!poll.organizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This research project predates the organization workspace model and has no owning organization to authorize against." });
      }
      const access = await requireOrgAccess(db, ctx.user.id, poll.organizationId, "editor");

      const fieldMap: Record<string, { column: keyof typeof civicPolls.$inferInsert; value: unknown }> = {};
      if (input.title !== undefined) fieldMap.title = { column: "title", value: input.title };
      if (input.question !== undefined) fieldMap.question = { column: "question", value: input.question };
      if (input.options !== undefined) fieldMap.options = { column: "optionsJson", value: input.options };
      if (input.whyItMatters !== undefined) fieldMap.whyItMatters = { column: "whyItMatters", value: input.whyItMatters };
      if (input.essentialBackground !== undefined) fieldMap.essentialBackground = { column: "essentialBackground", value: input.essentialBackground };
      if (input.category !== undefined) fieldMap.category = { column: "category", value: input.category };
      if (input.resultsVisibility !== undefined) fieldMap.resultsVisibility = { column: "resultsVisibility", value: input.resultsVisibility };

      const changedKeys = Object.keys(fieldMap);
      if (changedKeys.length === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "No fields to update were provided." });
      }

      // Preserve the original as a correction record BEFORE applying the
      // change -- if the update below fails, nothing was falsely recorded
      // as corrected, but the more important direction (never lose the
      // original) is guaranteed by writing it first.
      await db.transaction(async (tx: any) => {
        for (const key of changedKeys) {
          const { column, value } = fieldMap[key];
          await tx.insert(civicPollCorrections).values({
            pollId: poll.id,
            correctedByUserId: ctx.user.id,
            correctionType: "configuration_update",
            fieldName: key,
            previousValueJson: (poll as any)[column] ?? null,
            newValueJson: value as any,
            reason: input.reason,
          });
        }
        const updateSet: Record<string, unknown> = { updatedAt: new Date() };
        for (const key of changedKeys) updateSet[fieldMap[key].column as string] = fieldMap[key].value;
        await tx.update(civicPolls).set(updateSet).where(eq(civicPolls.id, poll.id));
        await tx.insert(civicPollAuditEvents).values({
          pollId: poll.id, actorUserId: ctx.user.id, actorRole: access.role,
          eventType: "configured", metadata: { changedFields: changedKeys, reason: input.reason },
        });
      });

      const [updated] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id)).limit(1);
      return updated;
    }),

  publishPoll: protectedProcedure
    .input(z.object({ pollId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, input.pollId)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      if (!poll.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      // Publishing is a bigger step than editing a draft -- requires admin
      // or owner, not merely editor.
      const access = await requireOrgAccess(db, ctx.user.id, poll.organizationId, "admin");
      if (poll.status !== "draft") {
        throw new TRPCError({ code: "BAD_REQUEST", message: `Only a draft research project can be published (current status: ${poll.status}).` });
      }
      await db.update(civicPolls).set({ status: "active", publishedAt: new Date(), publishedByUserId: ctx.user.id, updatedAt: new Date() }).where(eq(civicPolls.id, poll.id));
      await db.insert(civicPollAuditEvents).values({ pollId: poll.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "published", metadata: {} });
      const [updated] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "poll", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status,
        county: updated.county, jurisdiction: updated.jurisdiction, category: updated.category,
        participationClosesAt: updated.closingDate,
      });
      return updated;
    }),

  closePoll: protectedProcedure
    .input(z.object({ pollId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, input.pollId)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      if (!poll.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      const access = await requireOrgAccess(db, ctx.user.id, poll.organizationId, "admin");
      if (poll.status !== "active") {
        throw new TRPCError({ code: "BAD_REQUEST", message: `Only an active research project can be closed (current status: ${poll.status}).` });
      }
      await db.update(civicPolls).set({ status: "closed", updatedAt: new Date() }).where(eq(civicPolls.id, poll.id));
      await db.insert(civicPollAuditEvents).values({ pollId: poll.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "closed", metadata: {} });
      const [updated] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "poll", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status,
        county: updated.county, jurisdiction: updated.jurisdiction, category: updated.category,
        participationClosesAt: updated.closingDate,
      });
      return updated;
    }),

  // Publishes a NEW aggregate snapshot (append-only -- civic_poll_aggregates
  // is immutable at the DB level; a corrected aggregate is always a new
  // row, ordered by generatedAt, never an in-place rewrite of a prior one).
  // Computed here from the real civic_poll_responses rows -- the org never
  // supplies the numbers themselves.
  publishAggregate: protectedProcedure
    .input(z.object({
      pollId: z.number(),
      methodologyNotes: z.string().trim().max(2000).optional(),
      // Real published results exclude system-generated pre-launch
      // interface-testing data by default (requirement #8: never present
      // manufactured votes as real public responses). Set true only to
      // knowingly publish a seed-inclusive demo aggregate.
      includeSeedData: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, input.pollId)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      if (!poll.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      const access = await requireOrgAccess(db, ctx.user.id, poll.organizationId, "admin");

      const responses = await db.select().from(civicPollResponses)
        .where(input.includeSeedData
          ? eq(civicPollResponses.pollId, poll.id)
          : and(eq(civicPollResponses.pollId, poll.id), eq(civicPollResponses.isSeedData, false)));
      const options = jsonValue<any[]>(poll.optionsJson, []);
      const optionCounts = new Map(options.map(option => [option.id, 0]));
      const countyCounts = new Map<string, number>();
      for (const response of responses) {
        if (optionCounts.has(response.voteId)) {
          optionCounts.set(response.voteId, (optionCounts.get(response.voteId) ?? 0) + 1);
        }
        if (response.county) countyCounts.set(response.county, (countyCounts.get(response.county) ?? 0) + 1);
      }
      const total = responses.length;
      const distributionJson = options.map(option => {
        const count = optionCounts.get(option.id) ?? 0;
        return { optionId: option.id, label: option.label, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0 };
      });
      const regionalBreakdownJson = [...countyCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([county, count]) => ({ county, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0 }));

      const [aggregate] = await db.insert(civicPollAggregates).values({
        pollId: poll.id,
        totalResponses: total,
        distributionJson,
        topDriversJson: [],
        regionalBreakdownJson,
        methodologyNotes: input.methodologyNotes ?? `Published aggregate over ${total} recorded response(s), computed directly from civic_poll_responses.${input.includeSeedData ? " Includes system-generated pre-launch interface-testing data." : " System-generated pre-launch interface-testing data excluded."}`,
        isPublished: true,
        publishedAt: new Date(),
        publishedBy: ctx.user.id,
      }).returning();

      await db.insert(civicPollAuditEvents).values({
        pollId: poll.id, actorUserId: ctx.user.id, actorRole: access.role,
        eventType: "aggregate_published", metadata: { aggregateId: aggregate.id, totalResponses: total, includeSeedData: input.includeSeedData },
      });

      return aggregate;
    }),

  // Full transparency trail for one research project: every configure/
  // publish/close/aggregate-publish action taken (with who and why), every
  // correction ever recorded, AND any raw row-level edit the immutability
  // trigger detected outside the normal application flow. Never includes a
  // single respondent-level row -- this is provenance of the PROJECT's
  // configuration history, not of who voted for what.
  getPollAuditTrail: protectedProcedure
    .input(z.object({ pollId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, input.pollId)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      if (!poll.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      await requireOrgAccess(db, ctx.user.id, poll.organizationId, "viewer");

      const [auditEvents, corrections] = await Promise.all([
        db.select().from(civicPollAuditEvents).where(eq(civicPollAuditEvents.pollId, poll.id)).orderBy(desc(civicPollAuditEvents.createdAt)),
        db.select().from(civicPollCorrections).where(eq(civicPollCorrections.pollId, poll.id)).orderBy(desc(civicPollCorrections.createdAt)),
      ]);
      return { auditEvents, corrections };
    }),

  // ═══════════════════════════════════════════════════════════════════
  // CIPE RESEARCH PROJECTS (migration 0076) — the layer above individual
  // polls: Organization -> Research Workspace -> Research Project ->
  // Poll/Survey (civic_polls, unchanged). A project carries the real
  // research metadata (methodology/fieldwork/sample/coverage/provenance/
  // publication status) the September 20 launch mandate requires, and
  // groups several related polls under one national issue.
  // ═══════════════════════════════════════════════════════════════════

  createResearchProject: protectedProcedure
    .input(z.object({
      organizationId: z.number(),
      title: z.string().trim().min(5).max(512),
      topicSlug: z.string().trim().min(2).max(64),
      description: z.string().trim().optional(),
      sourceReference: z.string().trim().optional(),
      methodology: z.string().trim().optional(),
      fieldworkStartDate: z.string().datetime().optional(),
      fieldworkEndDate: z.string().datetime().optional(),
      sampleSize: z.number().int().positive().optional(),
      sampleDescription: z.string().trim().optional(),
      geographicCoverage: z.string().trim().max(255).optional(),
      targetPopulation: z.string().trim().optional(),
      provenanceType: z.enum(["historical_published_research", "organization_research", "haki_cipe_launch_research"]).default("haki_cipe_launch_research"),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const access = await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      const [created] = await db.insert(civicResearchProjects).values({
        organizationId: input.organizationId,
        title: input.title,
        topicSlug: input.topicSlug,
        description: input.description ?? null,
        sourceReference: input.sourceReference ?? null,
        methodology: input.methodology ?? null,
        fieldworkStartDate: input.fieldworkStartDate ? new Date(input.fieldworkStartDate) : null,
        fieldworkEndDate: input.fieldworkEndDate ? new Date(input.fieldworkEndDate) : null,
        sampleSize: input.sampleSize ?? null,
        sampleDescription: input.sampleDescription ?? null,
        geographicCoverage: input.geographicCoverage ?? null,
        targetPopulation: input.targetPopulation ?? null,
        provenanceType: input.provenanceType,
        publicationStatus: "draft",
        createdByUserId: ctx.user.id,
      }).returning();
      await db.insert(civicResearchProjectAuditEvents).values({
        researchProjectId: created.id, actorUserId: ctx.user.id, actorRole: access.role,
        eventType: "created", metadata: { title: input.title, topicSlug: input.topicSlug, provenanceType: input.provenanceType },
      });
      return created;
    }),

  publishResearchProject: protectedProcedure
    .input(z.object({ researchProjectId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [project] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      const access = await requireOrgAccess(db, ctx.user.id, project.organizationId, "admin");
      await db.update(civicResearchProjects).set({ publicationStatus: "published", updatedAt: new Date() }).where(eq(civicResearchProjects.id, project.id));
      await db.insert(civicResearchProjectAuditEvents).values({
        researchProjectId: project.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "published", metadata: {},
      });
      const [updated] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, project.id)).limit(1);
      return updated;
    }),

  // Recalibrate a research project's real methodology/sample/coverage
  // metadata before real public voting begins -- the project-level
  // counterpart to updatePollConfiguration above. Every changed field's
  // before/after value is preserved in the audit trail (never silently
  // overwritten with no record); the project row itself may still be
  // edited (this is configuration, not a vote), consistent with how
  // civic_polls itself remains editable too.
  updateResearchProject: protectedProcedure
    .input(z.object({
      researchProjectId: z.number(),
      reason: z.string().trim().min(3, "A reason is required for the audit trail"),
      title: z.string().trim().min(5).max(512).optional(),
      description: z.string().trim().optional(),
      sourceReference: z.string().trim().optional(),
      methodology: z.string().trim().optional(),
      fieldworkStartDate: z.string().datetime().optional(),
      fieldworkEndDate: z.string().datetime().optional(),
      sampleSize: z.number().int().positive().optional(),
      sampleDescription: z.string().trim().optional(),
      geographicCoverage: z.string().trim().max(255).optional(),
      targetPopulation: z.string().trim().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [project] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      const access = await requireOrgAccess(db, ctx.user.id, project.organizationId, "editor");

      const fieldMap: Record<string, unknown> = {};
      const before: Record<string, unknown> = {};
      for (const key of ["title", "description", "sourceReference", "methodology", "sampleSize", "sampleDescription", "geographicCoverage", "targetPopulation"] as const) {
        if (input[key] !== undefined) { fieldMap[key] = input[key]; before[key] = (project as any)[key]; }
      }
      if (input.fieldworkStartDate !== undefined) { fieldMap.fieldworkStartDate = new Date(input.fieldworkStartDate); before.fieldworkStartDate = project.fieldworkStartDate; }
      if (input.fieldworkEndDate !== undefined) { fieldMap.fieldworkEndDate = new Date(input.fieldworkEndDate); before.fieldworkEndDate = project.fieldworkEndDate; }
      if (Object.keys(fieldMap).length === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "No fields to update were provided." });
      }

      await db.update(civicResearchProjects).set({ ...fieldMap, updatedAt: new Date() }).where(eq(civicResearchProjects.id, project.id));
      await db.insert(civicResearchProjectAuditEvents).values({
        researchProjectId: project.id, actorUserId: ctx.user.id, actorRole: access.role,
        eventType: "configured", metadata: { reason: input.reason, before, after: fieldMap },
      });
      const [updated] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, project.id)).limit(1);
      return updated;
    }),

  getResearchProjectAuditTrail: protectedProcedure
    .input(z.object({ researchProjectId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [project] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      await requireOrgAccess(db, ctx.user.id, project.organizationId, "viewer");
      const [auditEvents, transfers] = await Promise.all([
        db.select().from(civicResearchProjectAuditEvents).where(eq(civicResearchProjectAuditEvents.researchProjectId, project.id)).orderBy(desc(civicResearchProjectAuditEvents.createdAt)),
        db.select().from(civicResearchProjectTransfers).where(eq(civicResearchProjectTransfers.researchProjectId, project.id)).orderBy(desc(civicResearchProjectTransfers.createdAt)),
      ]);
      return { auditEvents, transfers };
    }),

  listMyOrganizationResearchProjects: protectedProcedure
    .input(z.object({ organizationId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "viewer");
      const projects = await db.select().from(civicResearchProjects)
        .where(eq(civicResearchProjects.organizationId, input.organizationId))
        .orderBy(desc(civicResearchProjects.createdAt));
      return projects;
    }),

  // Public, citizen-facing: only published projects, grouped so a visitor
  // can browse "Cost of Living" and see every one of its sub-question
  // polls together, with the real methodology/provenance shown alongside.
  listResearchProjects: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const projects = await db.select().from(civicResearchProjects)
      .where(eq(civicResearchProjects.publicationStatus, "published"))
      .orderBy(desc(civicResearchProjects.createdAt));
    return projects;
  }),

  getResearchProjectWithPolls: publicProcedure
    .input(z.object({ researchProjectId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [project] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
      if (!project || project.publicationStatus !== "published") throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      const polls = await db.select().from(civicPolls)
        .where(and(eq(civicPolls.researchProjectId, project.id), or(eq(civicPolls.status, "active"), eq(civicPolls.status, "closed"))));
      return { project, polls: polls.map(mapCanonicalPoll) };
    }),

  // Formal ownership transfer -- an inherently cross-organization
  // arbitration (moving a project FROM one independent research
  // organization TO another), so this is HAKI platform governance, not
  // something either party can do unilaterally to itself. Moves the
  // project AND every one of its polls to the new owner in one
  // transaction; every historical response/receipt/aggregate/correction/
  // audit-event row is left completely untouched -- only *who currently
  // manages* the project changes, never its history.
  transferProjectOwnership: adminProcedure
    .input(z.object({ researchProjectId: z.number(), toOrganizationId: z.number(), reason: z.string().trim().min(3) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [project] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, input.researchProjectId)).limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Research project not found." });
      const [toOrg] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, input.toOrganizationId)).limit(1);
      if (!toOrg) throw new TRPCError({ code: "NOT_FOUND", message: "Destination organization not found." });

      const affectedPolls = await db.select({ id: civicPolls.id }).from(civicPolls).where(eq(civicPolls.researchProjectId, project.id));

      await db.transaction(async (tx: any) => {
        await tx.insert(civicResearchProjectTransfers).values({
          researchProjectId: project.id,
          fromOrganizationId: project.organizationId,
          toOrganizationId: input.toOrganizationId,
          transferredByUserId: ctx.user.id,
          reason: input.reason,
        });
        await tx.update(civicResearchProjects).set({ organizationId: input.toOrganizationId, updatedAt: new Date() }).where(eq(civicResearchProjects.id, project.id));
        await tx.insert(civicResearchProjectAuditEvents).values({
          researchProjectId: project.id, actorUserId: ctx.user.id, actorRole: "haki_admin",
          eventType: "ownership_transferred",
          metadata: { fromOrganizationId: project.organizationId, toOrganizationId: input.toOrganizationId, reason: input.reason, pollsTransferred: affectedPolls.length },
        });
        for (const poll of affectedPolls) {
          await tx.update(civicPolls).set({ organizationId: input.toOrganizationId, updatedAt: new Date() }).where(eq(civicPolls.id, poll.id));
          await tx.insert(civicPollAuditEvents).values({
            pollId: poll.id, actorUserId: ctx.user.id, actorRole: "haki_admin",
            eventType: "ownership_transferred",
            metadata: { fromOrganizationId: project.organizationId, toOrganizationId: input.toOrganizationId, reason: input.reason },
          });
        }
      });

      const [updated] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, project.id)).limit(1);
      return { project: updated, pollsTransferred: affectedPolls.length };
    }),
});
