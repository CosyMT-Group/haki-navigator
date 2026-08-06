import { getDb } from "../db";
import { civicPollReceipts, civicPollResponses, civicPolls } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

const DEMO_SOURCE_URL = "https://example.com/placeholder";

const DEMO_POLLS = [
  {
    slug: "demo-digital-services-eco-levy",
    title: "Demonstration Poll: Digital Services Tax & Eco-Levy",
    organizationName: "Example Civic Policy Forum",
    organizationType: "independent_agency",
    isIssuerVerified: false,
    whyItMatters: "Illustrates how a citizen poll can present policy context before collecting an opinion.",
    essentialBackground: "This is demonstration layout data. It is not a real government proposal or policy result.",
    estimatedTimeSeconds: 20,
    closingDate: new Date("2026-12-20T23:59:59+03:00"),
    timezone: "Africa/Nairobi",
    category: "Finance & Taxation",
    jurisdiction: "national",
    pollType: "scale_5",
    question: "Which statement best reflects your current view of the illustrative proposal?",
    optionsJson: [
      { id: "strongly_support", label: "Strongly support" },
      { id: "support", label: "Support with reservations" },
      { id: "neutral", label: "Undecided" },
      { id: "oppose", label: "Oppose" },
      { id: "strongly_oppose", label: "Strongly oppose" },
    ],
    influenceReasonsJson: ["Household cost", "Environmental impact", "Revenue transparency"],
    status: "active",
    isDemo: true,
    sourceUrl: DEMO_SOURCE_URL,
    verificationStatus: "demo",
  },
  {
    slug: "demo-nairobi-mobility-scenarios",
    title: "Demonstration Poll: Nairobi CBD Mobility Scenarios",
    organizationName: "Example Community Planning Lab",
    organizationType: "county",
    isIssuerVerified: false,
    whyItMatters: "Illustrates scenario comparison for a local planning discussion.",
    essentialBackground: "This is demonstration layout data. It is not a county plan, transport directive, or official consultation.",
    estimatedTimeSeconds: 15,
    closingDate: new Date("2026-12-20T23:59:59+03:00"),
    timezone: "Africa/Nairobi",
    category: "Urban Planning & Transport",
    jurisdiction: "county",
    county: "Nairobi",
    pollType: "scenario_comparison",
    question: "Which illustrative mobility scenario would you explore further?",
    scenariosJson: [
      { id: "scenario_a", title: "Walking and public transport priority", description: "Illustrative scenario only.", pros: ["Potentially safer walking"], cons: ["Requires implementation planning"] },
      { id: "scenario_b", title: "Mixed access and parking investment", description: "Illustrative scenario only.", pros: ["Maintains mixed access"], cons: ["May require more capital"] },
    ],
    optionsJson: [
      { id: "scenario_a", label: "Walking and public transport priority" },
      { id: "scenario_b", label: "Mixed access and parking investment" },
      { id: "neither", label: "Neither / propose an alternative" },
    ],
    influenceReasonsJson: ["Commute time", "Accessibility", "Air quality"],
    status: "active",
    isDemo: true,
    sourceUrl: DEMO_SOURCE_URL,
    verificationStatus: "demo",
  },
  {
    slug: "demo-ai-health-data-privacy",
    title: "Demonstration Survey: AI Healthcare Data Privacy",
    organizationName: "Example Health Data Working Group",
    organizationType: "other",
    isIssuerVerified: false,
    whyItMatters: "Illustrates a yes/no survey with an undecided option and a plain-language privacy note.",
    essentialBackground: "This is demonstration layout data. It does not describe a current health policy or official position.",
    estimatedTimeSeconds: 20,
    closingDate: new Date("2026-12-20T23:59:59+03:00"),
    timezone: "Africa/Nairobi",
    category: "Data Privacy & Tech",
    jurisdiction: "national",
    pollType: "yes_no",
    question: "Should an illustrative healthcare AI system require explicit consent before processing patient data?",
    optionsJson: [
      { id: "yes", label: "Yes — explicit consent" },
      { id: "no_opt_out", label: "No — opt-out may be sufficient" },
      { id: "undecided", label: "Undecided" },
    ],
    influenceReasonsJson: ["Patient autonomy", "Privacy", "Quality of care"],
    status: "active",
    isDemo: true,
    sourceUrl: DEMO_SOURCE_URL,
    verificationStatus: "demo",
  },
  {
    slug: "demo-community-health-funding",
    title: "Demonstration Survey: Community Health Funding Priorities",
    organizationName: "Example Community Health Lab",
    organizationType: "other",
    isIssuerVerified: false,
    whyItMatters: "Illustrates budget-priority options for a community feedback flow.",
    essentialBackground: "This is demonstration layout data. The values do not represent a real budget or funding allocation.",
    estimatedTimeSeconds: 25,
    closingDate: new Date("2026-12-20T23:59:59+03:00"),
    timezone: "Africa/Nairobi",
    category: "Healthcare Policy",
    jurisdiction: "national",
    pollType: "budget_allocation",
    question: "Which illustrative health priority should receive more attention?",
    budgetCategoriesJson: [
      { id: "maternal", label: "Maternal and child health", currentAllocPct: 30 },
      { id: "chronic", label: "Chronic illness support", currentAllocPct: 35 },
      { id: "emergency", label: "Emergency response", currentAllocPct: 20 },
      { id: "primary", label: "Primary community clinics", currentAllocPct: 15 },
    ],
    optionsJson: [
      { id: "prioritize_chronic", label: "Prioritize chronic illness support" },
      { id: "prioritize_maternal", label: "Prioritize maternal and child health" },
      { id: "balanced", label: "Keep a balanced allocation" },
    ],
    influenceReasonsJson: ["Household affordability", "Access", "Fairness"],
    status: "active",
    isDemo: true,
    sourceUrl: DEMO_SOURCE_URL,
    verificationStatus: "demo",
  },
];

export async function seedPolls(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  for (const poll of DEMO_POLLS) {
    const [existing] = await db
      .select({ id: civicPolls.id })
      .from(civicPolls)
      .where(eq(civicPolls.slug, poll.slug))
      .limit(1);

    let pollId = existing?.id;
    if (!pollId) {
      const [created] = await db.insert(civicPolls).values(poll).returning({ id: civicPolls.id });
      pollId = created?.id;
    }
    if (!pollId) continue;

    const [existingResponse] = await db
      .select({ id: civicPollResponses.id })
      .from(civicPollResponses)
      .where(eq(civicPollResponses.pollId, pollId))
      .limit(1);
    if (!existingResponse) {
      const options = Array.isArray(poll.optionsJson) ? poll.optionsJson as Array<{ id: string }> : [];
      const demoVotes = [
        { voteId: options[0]?.id ?? "undecided", reasons: ["Clarity"], county: "Nairobi" },
        { voteId: options[1]?.id ?? options[0]?.id ?? "undecided", reasons: ["Accessibility"], county: "Mombasa" },
        { voteId: options[2]?.id ?? options[0]?.id ?? "undecided", reasons: ["Affordability"], county: "Kisumu" },
      ];
      for (const [index, vote] of demoVotes.entries()) {
        const [response] = await db.insert(civicPollResponses).values({
          pollId,
          sessionToken: `demo-poll-${poll.slug}-${index + 1}`,
          voteId: vote.voteId,
          selectedReasonsJson: vote.reasons,
          county: vote.county,
          enableNotifications: false,
          consentGiven: true,
          isAnonymous: true,
        }).returning({ id: civicPollResponses.id });
        if (response) {
          await db.insert(civicPollReceipts).values({
            responseId: response.id,
            receiptCode: `DEMO-POLL-${poll.slug.slice(0, 12).toUpperCase()}-${index + 1}`,
          });
        }
      }
    }
  }

  console.log(`[SeedPolls] Ensured ${DEMO_POLLS.length} clearly labelled demonstration polls with illustrative responses.`);
}
