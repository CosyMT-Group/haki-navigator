from pathlib import Path

path = Path("/home/ubuntu/haki-navigator/server/routers/cipe.ts")
text = path.read_text()
start = text.index("  // ── 8b. Decision Intelligence Engine Endpoint")
end = text.index("  // ── 9. Institutional Consultation Creation", start)
replacement = '''  // ── 8b. Decision Intelligence Engine Endpoint ────────────────────────────
  getDecisionIntelligence: publicProcedure
    .input(z.object({ consultationId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      const analytics = await buildMeasuredCivicAnalytics(input?.consultationId);
      const totalParticipants = analytics.overallStats.totalParticipants;
      const supportPct = analytics.overallStats.overallSupportRatioPct;
      const measured = analytics.dataStatus === "measured";

      return {
        dataStatus: analytics.dataStatus,
        methodologyNotes: analytics.methodologyNotes,
        executiveBrief: {
          title: input?.consultationId ? "CIPE Consultation Decision Brief" : "CIPE Civic Intelligence Brief",
          subtitle: measured
            ? `Derived from ${totalParticipants.toLocaleString()} privacy-safe stored responses`
            : "No measured aggregate is available for this scope",
          date: new Date().toISOString(),
          issuingBody: "HAKI Civic Intelligence Engine",
          status: measured ? "Measured aggregate" : "Insufficient data",
          executiveSummaryText: measured
            ? `Stored responses indicate ${supportPct}% support within the published aggregate scope. This summary is descriptive and does not infer causality or representativeness.`
            : "Decision recommendations are withheld until the response threshold and source-quality requirements are met.",
          totalParticipants,
          verifiedParticipantsPct: analytics.overallStats.verifiedParticipantsPct,
          dataQualityScore: analytics.overallStats.dataQualityScore,
          confidenceInterval: analytics.overallStats.confidenceInterval,
          overallSupportPct: supportPct,
          supportChangePct: null,
          polarizationIndex: null,
          uncertaintyPct: null,
          topSupportDrivers: analytics.topSupportThemes.map((item: any) => item.theme),
          topOppositionDrivers: analytics.topConcernThemes.map((item: any) => item.theme),
          unexpectedFindings: [],
          regionalVariations: analytics.geographicDistribution.map((item: any) => `${item.county}: ${item.percentage}% of published responses`),
          recommendedActions: [],
          confidenceScore: analytics.overallStats.dataQualityScore,
        },
        nationalSentiment: {
          overallSupportPct: supportPct,
          supportChangePct: null,
          marginOfError: analytics.overallStats.confidenceInterval,
          confidenceIntervalPct: measured ? 95 : null,
          polarizationIndex: null,
          polarizationLabel: measured ? "Descriptive only" : "Unavailable",
          undecidedPct: null,
          consensusScore: measured ? supportPct : null,
          supportDrivers: analytics.topSupportThemes,
          concernDrivers: analytics.topConcernThemes,
        },
        geographicDistribution: analytics.geographicDistribution,
        methodology: {
          source: "participation_responses, response_answers, cipe_memoranda, and cipe_analytics_daily",
          privacyThreshold: analytics.privacyThreshold,
          measured,
        },
      };
    }),

'''
path.write_text(text[:start] + replacement + text[end:])
