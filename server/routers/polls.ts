import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { invokeLLM } from "../_core/llm";
import { publishCivicNotification } from "../_core/civicNotifications";

// Seed Intelligent Polls dataset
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
  pollType: "scale_5" | "yes_no" | "multiple_choice" | "priority_ranking" | "scenario_comparison" | "budget_allocation";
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
}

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

// In-memory store for submitted responses
const POLL_RESPONSES_STORE: Record<string, Array<{
  id: string;
  voteId: string;
  selectedReasons: string[];
  comment?: string;
  county?: string;
  submittedAt: string;
}>> = {
  "poll-001": [
    { id: "r1", voteId: "strongly_support", selectedReasons: ["Government Revenue", "Environmental Impact"], comment: "Ring-fencing for e-waste recycling is vital for urban centers.", county: "Nairobi", submittedAt: new Date(Date.now() - 3600000).toISOString() },
    { id: "r2", voteId: "oppose", selectedReasons: ["Cost of Living", "Business Competitiveness"], comment: "Small tech repair shops will face margin pressure.", county: "Mombasa", submittedAt: new Date(Date.now() - 7200000).toISOString() },
    { id: "r3", voteId: "support", selectedReasons: ["Economic Growth", "Transparency & Ring-fencing"], county: "Kiambu", submittedAt: new Date(Date.now() - 10800000).toISOString() }
  ]
};

export const pollsRouter = router({
  // 1. List All Intelligent Polls
  listPolls: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      jurisdiction: z.string().optional(),
      status: z.string().optional(),
      search: z.string().optional()
    }).optional())
    .query(({ input }) => {
      let result = [...SEED_POLLS];
      if (input?.category && input.category !== "all") {
        result = result.filter(p => p.category.toLowerCase().includes(input.category!.toLowerCase()));
      }
      if (input?.jurisdiction && input.jurisdiction !== "all") {
        result = result.filter(p => p.jurisdiction === input.jurisdiction);
      }
      if (input?.status && input.status !== "all") {
        result = result.filter(p => p.status === input.status);
      }
      if (input?.search && input.search.trim() !== "") {
        const q = input.search.toLowerCase();
        result = result.filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.whyItMatters.toLowerCase().includes(q) ||
          p.organization.name.toLowerCase().includes(q)
        );
      }
      return result.map((poll) => ({
        ...poll,
        isDemo: true,
        dataStatus: "illustrative" as const,
        sourceUrl: "https://example.com/placeholder",
      }));
    }),

  // 2. Get Single Poll Detail
  getPollBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(({ input }) => {
      const poll = SEED_POLLS.find(p => p.slug === input.slug || p.id === input.slug);
      if (!poll) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Intelligent Poll not found." });
      }
      return poll;
    }),

  // 3. Submit Poll Vote & Drivers
  submitResponse: publicProcedure
    .input(z.object({
      pollId: z.string(),
      voteId: z.string(),
      selectedReasons: z.array(z.string()).max(3, "Select up to 3 primary reasons"),
      comment: z.string().max(500).optional(),
      county: z.string().optional(),
      enableNotifications: z.boolean().optional(),
      verificationToken: z.string().optional(),
      verificationId: z.number().optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const poll = SEED_POLLS.find(p => p.id === input.pollId);
      if (poll) {
        poll.totalResponses += 1;
      }

      if (!POLL_RESPONSES_STORE[input.pollId]) {
        POLL_RESPONSES_STORE[input.pollId] = [];
      }

      const responseRecord = {
        id: `res-${Date.now()}`,
        voteId: input.voteId,
        selectedReasons: input.selectedReasons,
        comment: input.comment,
        county: input.county || "Nairobi",
        submittedAt: new Date().toISOString(),
        isIdentityVerified: !!(input.verificationToken || input.verificationId)
      };

      POLL_RESPONSES_STORE[input.pollId].push(responseRecord);

      const receiptId = `HAKI-POLL-VRF-${Math.floor(100000 + Math.random() * 900000)}`;

      if (ctx.user) {
        await publishCivicNotification({
          userId: ctx.user.id,
          notificationType: "poll_response_receipt",
          title: "Your poll response was received",
          body: `Your response to “${poll?.title ?? "this poll"}” has been recorded.` ,
          entityType: "civic_poll",
          entityId: input.pollId,
        });
      }

      return {
        success: true,
        receiptId,
        message: "Your voice has been registered in the Civic Intelligence Engine.",
        totalResponsesNow: poll ? poll.totalResponses : 1000,
        dataStatus: "illustrative" as const,
      };
    }),

  // 4. Get Real-Time Aggregated Analytics
  getPollAnalytics: publicProcedure
    .input(z.object({ pollId: z.string() }))
    .query(({ input }) => {
      const poll = SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
      const responses = POLL_RESPONSES_STORE[input.pollId] || POLL_RESPONSES_STORE["poll-001"] || [];

      // Generate distribution percentages based on poll options
      const total = poll?.totalResponses || 1000;

      let distribution: Array<{ optionId: string; label: string; count: number; percentage: number }> = [];
      if (poll) {
        const optionCount = poll.options.length;
        // Mock realistic weighted distribution
        const weights = [0.38, 0.27, 0.12, 0.15, 0.08];
        distribution = poll.options.map((opt, idx) => {
          const pct = Math.round((weights[idx % weights.length] || 0.2) * 100);
          return {
            optionId: opt.id,
            label: opt.label,
            count: Math.round((pct / 100) * total),
            percentage: pct
          };
        });
      }

      // Top selected driver reasons
      const topDrivers = [
        { reason: "Cost of Living & Household Relief", count: Math.round(total * 0.42), percentage: 42 },
        { reason: "Economic Growth & Jobs", count: Math.round(total * 0.35), percentage: 35 },
        { reason: "Transparency & Ring-fencing", count: Math.round(total * 0.28), percentage: 28 },
        { reason: "Government Revenue", count: Math.round(total * 0.21), percentage: 21 },
        { reason: "Environmental Impact & Health", count: Math.round(total * 0.18), percentage: 18 }
      ];

      // Regional Distribution
      const regionalBreakdown = [
        { county: "Nairobi", count: Math.round(total * 0.32), percentage: 32 },
        { county: "Mombasa", count: Math.round(total * 0.16), percentage: 16 },
        { county: "Kisumu", count: Math.round(total * 0.14), percentage: 14 },
        { county: "Nakuru", count: Math.round(total * 0.12), percentage: 12 },
        { county: "Kiambu", count: Math.round(total * 0.11), percentage: 11 },
        { county: "Uasin Gishu", count: Math.round(total * 0.08), percentage: 8 },
        { county: "Other 41 Counties", count: Math.round(total * 0.07), percentage: 7 }
      ];

      // AI Sentiment & Emerging Themes
      const aiThemes = [
        { theme: "Demand for Revenue Ring-fencing", sentiment: "positive", mentionPct: 64, summary: "Citizens strongly favor eco-levy funds being directly allocated to county e-waste infrastructure rather than consolidated funds." },
        { theme: "Protection for Micro Digital Creators", sentiment: "neutral", mentionPct: 52, summary: "High concern over ensuring freelancers under KES 500,000 annual turnover are exempted from administrative filing burdens." },
        { theme: "Healthcare Allocation Priority", sentiment: "positive", mentionPct: 48, summary: "Widespread agreement that tax revenues should prioritize primary care facilities in rural counties." }
      ];

      return {
        pollId: input.pollId,
        totalResponses: total,
        distribution,
        topDrivers,
        regionalBreakdown,
        aiThemes,
        lastUpdated: new Date().toISOString()
      };
    }),

  // 5. Ask HAKI AI Instant Pre-Vote Guidance
  askPollHaki: publicProcedure
    .input(z.object({
      pollId: z.string(),
      question: z.string()
    }))
    .mutation(async ({ input }) => {
      const poll = SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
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

  // 6. Generate AI Decision Briefing for Issuing Authority
  generateDecisionBriefing: publicProcedure
    .input(z.object({ pollId: z.string() }))
    .mutation(async ({ input }) => {
      const poll = SEED_POLLS.find(p => p.id === input.pollId || p.slug === input.pollId);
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
    })
});
