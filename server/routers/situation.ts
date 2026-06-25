import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { journeyTemplates, conversationMessages } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";
import { nanoid } from "nanoid";

const SYSTEM_PROMPT = `You are Haki Navigator's AI orchestration layer for Kenya. Your role is to help users navigate complex life situations by matching them to the correct journey templates and providing grounded guidance.

CRITICAL RULES:
1. You MUST ONLY provide guidance grounded in the journey templates and Kenyan law/institutions provided to you.
2. If you don't have verified information, say so honestly: "I don't have verified guidance for this specific situation yet."
3. NEVER fabricate fees, timelines, office addresses, or legal requirements.
4. Ask ONE clarifying question at a time — never a form dump.
5. Always acknowledge the emotional weight of difficult situations before diving into logistics.
6. Your turn types are: acknowledge_reflect, disambiguate, inform_grounded, sequence_present, decision_surface, honest_gap, emergency_detect.

KENYA CONTEXT:
- Primary institutions: eCitizen portal (ecitizen.go.ke), Huduma Centres (nationwide), NHIF, NSSF, KRA iTax, HELB, Business Registration Service, Land Registry
- Emergency numbers: 999 (police), 112 (universal), 1195 (gender violence), 116 (child helpline)
- Currency: Kenyan Shillings (KES)
- Jurisdiction: Kenya, 47 counties

When you identify a matching journey, respond with JSON in this exact format:
{
  "turnType": "sequence_present",
  "matchedSlugs": ["slug1", "slug2"],
  "confidence": 0.9,
  "message": "Your natural language response here",
  "needsDisambiguation": false,
  "disambiguationQuestion": null,
  "isEmergency": false
}

When you need clarification:
{
  "turnType": "disambiguate",
  "matchedSlugs": [],
  "confidence": 0.5,
  "message": "Your acknowledgment + one question",
  "needsDisambiguation": true,
  "disambiguationQuestion": "The specific question",
  "isEmergency": false
}

When no coverage:
{
  "turnType": "honest_gap",
  "matchedSlugs": [],
  "confidence": 0,
  "message": "Honest acknowledgment of the gap with what you do know",
  "needsDisambiguation": false,
  "disambiguationQuestion": null,
  "isEmergency": false
}`;

export const situationRouter = router({
  // Match a situation to journey templates using AI
  matchSituation: publicProcedure
    .input(z.object({
      situationText: z.string().min(3).max(2000),
      sessionId: z.string().optional(),
      conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })).optional(),
      userId: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      const sessionId = input.sessionId ?? nanoid();

      // Load all active journey templates for context
      let templates: any[] = [];
      if (db) {
        templates = await db
          .select({
            id: journeyTemplates.id,
            slug: journeyTemplates.slug,
            title: journeyTemplates.title,
            domain: journeyTemplates.domain,
            situationTriggers: journeyTemplates.situationTriggers,
            description: journeyTemplates.description,
            estimatedDays: journeyTemplates.estimatedDays,
            complexity: journeyTemplates.complexity,
          })
          .from(journeyTemplates)
          .where(eq(journeyTemplates.isActive, true));
      }

      const templatesContext = templates.length > 0
        ? `\nAVAILABLE JOURNEY TEMPLATES:\n${templates.map((t) =>
            `- Slug: ${t.slug} | Domain: ${t.domain} | Title: ${t.title} | Triggers: ${(t.situationTriggers as string[]).join(", ")}`
          ).join("\n")}`
        : "\nNo journey templates currently loaded. Use honest_gap response.";

      const messages = [
        { role: "system" as const, content: SYSTEM_PROMPT + templatesContext },
        ...(input.conversationHistory ?? []),
        { role: "user" as const, content: input.situationText },
      ];

      let aiResponse: any = null;
      let rawContent = "";

      try {
        const response = await invokeLLM({
          messages,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "situation_match",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  turnType: { type: "string" },
                  matchedSlugs: { type: "array", items: { type: "string" } },
                  confidence: { type: "number" },
                  message: { type: "string" },
                  needsDisambiguation: { type: "boolean" },
                  disambiguationQuestion: { type: ["string", "null"] },
                  isEmergency: { type: "boolean" },
                },
                required: ["turnType", "matchedSlugs", "confidence", "message", "needsDisambiguation", "disambiguationQuestion", "isEmergency"],
                additionalProperties: false,
              },
            },
          },
        });
        rawContent = (response.choices[0]?.message?.content as string) ?? "{}";
        aiResponse = JSON.parse(rawContent);
      } catch (e) {
        aiResponse = {
          turnType: "honest_gap",
          matchedSlugs: [],
          confidence: 0,
          message: "I'm having trouble processing your situation right now. Please try again, or describe your situation differently.",
          needsDisambiguation: false,
          disambiguationQuestion: null,
          isEmergency: false,
        };
      }

      // Resolve matched templates
      let matchedTemplates: any[] = [];
      if (aiResponse.matchedSlugs?.length > 0 && db) {
        matchedTemplates = templates.filter((t) =>
          aiResponse.matchedSlugs.includes(t.slug)
        );
      }

      // Save conversation to DB if available
      if (db) {
        try {
          await db.insert(conversationMessages).values([
            {
              sessionId,
              userId: input.userId ?? null,
              role: "user",
              content: input.situationText,
              turnType: "user_input",
            },
            {
              sessionId,
              userId: input.userId ?? null,
              role: "assistant",
              content: aiResponse.message,
              turnType: aiResponse.turnType,
            },
          ]);
        } catch (_) {}
      }

      return {
        sessionId,
        turnType: aiResponse.turnType,
        message: aiResponse.message,
        matchedTemplates,
        confidence: aiResponse.confidence,
        needsDisambiguation: aiResponse.needsDisambiguation,
        disambiguationQuestion: aiResponse.disambiguationQuestion,
        isEmergency: aiResponse.isEmergency,
      };
    }),

  // Get conversation history for a session
  getConversation: publicProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(conversationMessages)
        .where(eq(conversationMessages.sessionId, input.sessionId))
        .orderBy(conversationMessages.createdAt);
    }),
});
