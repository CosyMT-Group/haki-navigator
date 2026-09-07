/**
 * Public Participation Engine redesign: the first real theme-extraction
 * capability for CIPE. Before this, `civic_poll_aggregates.aiThemesJson`
 * and `getCivicAnalytics`'s `topSupportThemes`/`topConcernThemes` existed
 * as fields (and, in IntelligentPollExperience.tsx, actual UI copy
 * promising "HAKI AI automatically categorizes free-text comments into
 * recurring key themes") -- but no code anywhere ever computed them. This
 * module is the real implementation: given a domain + a set of real
 * stored free-text strings, it calls invokeLLM with a JSON-schema-
 * constrained response format so the output is always structurally
 * parseable, never invented content presented as fact-shaped prose.
 *
 * Constitutional discipline carried over from the immutable-voting work:
 * this NEVER touches the underlying response rows, and the cache table
 * (civic_theme_analyses) is a read-side derived artifact, not a
 * participation record -- it can be safely recomputed at any time.
 */
import { getDb } from "../db";
import { civicThemeAnalyses } from "../../drizzle/schema";
import { and, eq } from "drizzle-orm";
import { invokeLLM } from "./llm";

export type ThemeAnalysis = {
  themes: Array<{
    label: string;
    mentionCount: number;
    representativeExcerpt: string;
    stance: "support" | "concern" | "neutral" | "mixed";
  }>;
};

const THEME_SCHEMA = {
  name: "participation_theme_analysis",
  strict: true,
  schema: {
    type: "object",
    properties: {
      themes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            label: { type: "string", description: "A short (2-6 word) theme name" },
            mentionCount: { type: "integer", description: "How many of the provided responses touch on this theme" },
            representativeExcerpt: { type: "string", description: "A short, real quote or close paraphrase from the provided responses illustrating this theme -- never invented" },
            stance: { type: "string", enum: ["support", "concern", "neutral", "mixed"] },
          },
          required: ["label", "mentionCount", "representativeExcerpt", "stance"],
          additionalProperties: false,
        },
      },
    },
    required: ["themes"],
    additionalProperties: false,
  },
} as const;

const MIN_RESPONSES_FOR_ANALYSIS = 3;

/**
 * Computes (or returns a cached) theme analysis for a set of real
 * free-text strings. Returns null when there isn't enough real text to
 * analyze meaningfully -- callers must show an honest "not enough
 * responses yet" state rather than an empty themes list that could be
 * mistaken for "no themes found."
 */
export async function computeThemeAnalysis(
  domainType: "poll" | "survey" | "consultation" | "petition" | "hearing",
  domainEntityId: number,
  texts: string[],
  questionId: number = 0,
  options: { forceRecompute?: boolean; contextLabel?: string } = {},
): Promise<{ analysis: ThemeAnalysis; inputCount: number; computedAt: Date; cached: boolean } | null> {
  const realTexts = texts.map((t) => t?.trim()).filter((t): t is string => !!t && t.length > 3);
  if (realTexts.length < MIN_RESPONSES_FOR_ANALYSIS) return null;

  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  if (!options.forceRecompute) {
    const [cached] = await db.select().from(civicThemeAnalyses)
      .where(and(eq(civicThemeAnalyses.domainType, domainType), eq(civicThemeAnalyses.domainEntityId, domainEntityId), eq(civicThemeAnalyses.questionId, questionId)))
      .limit(1);
    if (cached && cached.inputCount === realTexts.length) {
      return { analysis: cached.themesJson as ThemeAnalysis, inputCount: cached.inputCount, computedAt: cached.computedAt, cached: true };
    }
  }

  const prompt = `You are analyzing REAL public participation responses submitted to a Kenyan civic platform${options.contextLabel ? ` regarding: ${options.contextLabel}` : ""}. Below are ${realTexts.length} real free-text responses. Identify the recurring themes actually present in this text -- do not invent themes that aren't grounded in the provided responses, and do not fabricate quotes; representativeExcerpt must be a real excerpt or a faithful close paraphrase of something in the provided text.\n\nResponses:\n${realTexts.map((t, i) => `${i + 1}. ${t}`).join("\n")}`;

  const result = await invokeLLM({
    messages: [{ role: "user", content: prompt }],
    outputSchema: THEME_SCHEMA,
    maxTokens: 1500,
  });
  const content = result.choices[0]?.message?.content;
  const raw = typeof content === "string" ? content : Array.isArray(content) ? content.map((c: any) => c.text ?? "").join("") : "";
  let analysis: ThemeAnalysis;
  try {
    analysis = JSON.parse(raw);
  } catch {
    throw new Error("Theme analysis: LLM did not return valid JSON despite a constrained schema.");
  }

  const computedAt = new Date();
  await db.insert(civicThemeAnalyses).values({
    domainType, domainEntityId, questionId,
    themesJson: analysis, inputCount: realTexts.length, computedAt, computedByModel: result.model ?? null,
  }).onConflictDoUpdate({
    target: [civicThemeAnalyses.domainType, civicThemeAnalyses.domainEntityId, civicThemeAnalyses.questionId],
    set: { themesJson: analysis, inputCount: realTexts.length, computedAt, computedByModel: result.model ?? null },
  });

  return { analysis, inputCount: realTexts.length, computedAt, cached: false };
}
