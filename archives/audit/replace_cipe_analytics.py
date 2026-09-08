from pathlib import Path

path = Path("/home/ubuntu/haki-navigator/server/routers/cipe.ts")
text = path.read_text()
start = text.index("  // ── 8. CIPE Civic Analytics Endpoint")
end = text.index("  // ── 8b. Decision Intelligence Engine Endpoint", start)
replacement = '''  // ── 8. CIPE Civic Analytics Endpoint ─────────────────────────────────────
  getCivicAnalytics: publicProcedure
    .input(z.object({ consultationId: z.number().optional() }).optional())
    .query(async ({ input }) => buildMeasuredCivicAnalytics(input?.consultationId)),

'''
path.write_text(text[:start] + replacement + text[end:])
