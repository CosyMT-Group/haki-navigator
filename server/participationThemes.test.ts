import { describe, expect, it, vi } from "vitest";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

import { invokeLLM } from "./_core/llm";
import { computeThemeAnalysis } from "./_core/participationThemes";
import { getDb } from "./db";
import { civicThemeAnalyses } from "../drizzle/schema";
import { and, eq } from "drizzle-orm";

const FAKE_ANALYSIS = {
  themes: [
    { label: "Cost of fuel", mentionCount: 2, representativeExcerpt: "Fuel prices are too high", stance: "concern" as const },
    { label: "Tax support for infrastructure", mentionCount: 1, representativeExcerpt: "I support the new tax", stance: "support" as const },
  ],
};

const REAL_TEXTS = [
  "Fuel prices are too high and it's affecting my daily commute to work.",
  "The cost of maize flour has doubled this year, my family struggles to afford food.",
  "I support the new tax because it will fund better roads in my county.",
];

// Regression coverage for the first real theme-extraction capability
// (Public Participation Engine redesign). Previously, every UI surface
// that promised "AI-synthesized themes" (aiThemesJson, topSupportThemes,
// IntelligentPollExperience.tsx's own copy) had no implementation behind
// it -- this proves the real implementation is honest: it never invents
// an analysis for too little text, always calls the LLM with the real
// stored text, and caches rather than silently refabricating on every view.
describe("computeThemeAnalysis -- real theme extraction, never fabricated", () => {
  it("refuses to analyze when there isn't enough real text (never invents themes from a thin sample)", async () => {
    const result = await computeThemeAnalysis("survey", 555001, ["only one response"], 0, { forceRecompute: true });
    expect(result).toBeNull();
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("calls the real LLM with the real stored text and persists a real cache row", async () => {
    vi.mocked(invokeLLM).mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(FAKE_ANALYSIS) } }],
      model: "test-model",
    } as any);

    const result = await computeThemeAnalysis("survey", 555002, REAL_TEXTS, 0, { contextLabel: "test context", forceRecompute: true });
    expect(result).not.toBeNull();
    expect(result!.inputCount).toBe(3);
    expect(result!.cached).toBe(false);
    expect(result!.analysis.themes).toHaveLength(2);

    // The prompt actually sent to the LLM must contain the real response
    // text, not a placeholder -- this is what makes the analysis
    // grounded rather than invented.
    const callArgs = vi.mocked(invokeLLM).mock.calls[0][0];
    const promptText = JSON.stringify(callArgs.messages);
    expect(promptText).toContain("Fuel prices are too high");
    expect(callArgs.outputSchema).toBeDefined();

    const db = await getDb();
    const [row] = await db!.select().from(civicThemeAnalyses).where(and(eq(civicThemeAnalyses.domainType, "survey"), eq(civicThemeAnalyses.domainEntityId, 555002)));
    expect(row).toBeTruthy();
    expect(row.inputCount).toBe(3);
    expect((row.themesJson as any).themes).toHaveLength(2);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("returns the cached analysis instead of calling the LLM again when the input count hasn't changed", async () => {
    vi.mocked(invokeLLM).mockClear();
    vi.mocked(invokeLLM).mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(FAKE_ANALYSIS) } }],
      model: "test-model",
    } as any);

    const first = await computeThemeAnalysis("survey", 555003, REAL_TEXTS, 0, { forceRecompute: true });
    expect(first!.cached).toBe(false);
    expect(invokeLLM).toHaveBeenCalledTimes(1);

    const second = await computeThemeAnalysis("survey", 555003, REAL_TEXTS, 0);
    expect(second!.cached).toBe(true);
    expect(invokeLLM).toHaveBeenCalledTimes(1); // still 1 -- not called again
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("throws a clear error rather than silently returning garbage when the LLM violates its own schema contract", async () => {
    vi.mocked(invokeLLM).mockResolvedValue({
      choices: [{ message: { content: "not valid json {{{" } }],
      model: "test-model",
    } as any);
    await expect(computeThemeAnalysis("petition", 555004, REAL_TEXTS, 0, { forceRecompute: true })).rejects.toThrow();
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
