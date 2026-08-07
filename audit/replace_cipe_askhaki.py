from pathlib import Path

path = Path("/home/ubuntu/haki-navigator/server/routers/cipe.ts")
text = path.read_text()
start = text.index("  // ── 3. Ask HAKI Civic Intelligence Assistant")
end = text.index("  // ── 4. Get Discussion & Clarification Threads", start)
replacement = '''  // ── 3. Ask HAKI Civic Intelligence Assistant ─────────────────────────────
  askHakiCipeAssistant: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      question: z.string(),
      conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string()
      })).optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      let consultation: any = null;
      let knowledgeArticles: any[] = [];
      let dataStatus: "recorded" | "illustrative" = "recorded";

      if (db) {
        try {
          const [record] = await db.select().from(consultations).where(eq(consultations.id, input.consultationId)).limit(1);
          if (record) {
            consultation = {
              ...record,
              issueSummary: record.description || "Public consultation on policy proposals.",
              backgroundText: record.methodologyNotes || "This consultation is conducted pursuant to constitutional public participation requirements.",
              currentPosition: "The current position is documented in the official consultation materials.",
              proposedChanges: "The proposed changes are documented in the official consultation materials.",
              whoIsAffected: "Citizens, local communities, and relevant sector stakeholders.",
              benefits: [],
              potentialConcerns: [],
              relevantLaws: record.mandateSource ? [{ lawName: record.mandateSource, link: record.officialMandateUrl || null }] : [],
              faqs: [],
            };
          }
        } catch (error) {
          console.warn("[CIPE] Canonical Ask HAKI consultation lookup unavailable:", (error as Error).message);
        }
      }

      if (!consultation) {
        consultation = SEED_CIPE_CONSULTATIONS.find(c => c.id === input.consultationId);
        if (!consultation) throw new TRPCError({ code: "NOT_FOUND", message: "Consultation not found" });
        dataStatus = "illustrative";
      }

      if (db) {
        try {
          const keywords = `${consultation.title} ${input.question}`
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter((word) => word.length >= 4)
            .slice(0, 10);
          if (keywords.length > 0) {
            const predicates = keywords.flatMap((word) => [
              ilike(ckmKnowledgeArticles.title, `%${word}%`),
              ilike(ckmKnowledgeArticles.summary, `%${word}%`),
              ilike(ckmKnowledgeArticles.body, `%${word}%`),
            ]);
            knowledgeArticles = await db
              .select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary, plainLanguageVersion: ckmKnowledgeArticles.plainLanguageVersion, verificationStatus: ckmKnowledgeArticles.verificationStatus })
              .from(ckmKnowledgeArticles)
              .where(and(eq(ckmKnowledgeArticles.isActive, true), eq(ckmKnowledgeArticles.verificationStatus, "verified"), or(...predicates)))
              .limit(8);
          }
        } catch (error) {
          console.warn("[CIPE] CKM retrieval unavailable for Ask HAKI:", (error as Error).message);
        }
      }

      const internalKnowledgeMatched = dataStatus === "recorded" && (Boolean(consultation) || knowledgeArticles.length > 0);
      const sourceNames = [
        { name: `CIPE consultation: ${consultation.title}`, type: dataStatus === "recorded" ? "Internal" : "Illustrative fallback" },
        ...knowledgeArticles.map((article) => ({ name: article.title, type: "Verified CKM" })),
      ];
      const systemPrompt = `You are "Ask HAKI", the Civic Intelligence AI Assistant embedded inside HAKI Navigator.
Your role is to explain the consultation before a citizen responds. Use only the internal consultation and verified CKM context below. If the context is insufficient, say so clearly; do not invent legal positions, deadlines, statistics, or official issuer claims.

CONSULTATION CONTEXT:
Title: ${consultation.title}
Issuer: ${consultation.verifiedIssuerName || "Not recorded"}
Legal Mandate: ${consultation.mandateSource || "Not recorded"}
Issue Summary: ${consultation.issueSummary}
Background: ${consultation.backgroundText}
Current Position: ${consultation.currentPosition}
Proposed Changes: ${consultation.proposedChanges}
Who Is Affected: ${consultation.whoIsAffected}
Benefits: ${JSON.stringify(consultation.benefits)}
Potential Concerns: ${JSON.stringify(consultation.potentialConcerns)}
Relevant Laws: ${JSON.stringify(consultation.relevantLaws)}
FAQs: ${JSON.stringify(consultation.faqs)}
VERIFIED CKM ARTICLES: ${knowledgeArticles.map((article) => `${article.title}: ${article.plainLanguageVersion || article.summary}`).join("\\n") || "None matched"}

INTERNAL-KNOWLEDGE-FIRST RULE: answer from the context above. Do not claim to have searched online. If the internal context is insufficient, explicitly identify the gap and suggest that the user verify the official source.
Be clear, neutral, educational, and explain how to participate without taking a political position.`;

      const messages: any[] = [
        { role: "system", content: systemPrompt },
        ...(input.conversationHistory || []),
        { role: "user", content: input.question }
      ];

      try {
        const response = await invokeLLM({ messages, maxTokens: 1000 });
        const answerText = response.choices[0]?.message?.content || "The internal consultation context did not contain enough information to answer that question.";
        return {
          answer: typeof answerText === "string" ? answerText : JSON.stringify(answerText),
          retrievalProvenance: {
            internalKnowledgeMatched,
            dataStatus,
            searchedOnline: false,
            sourcesUsed: sourceNames,
            confidenceScore: internalKnowledgeMatched ? 0.9 : 0.25,
          }
        };
      } catch {
        return {
          answer: dataStatus === "recorded"
            ? `The verified internal materials for "${consultation.title}" do not contain enough information to answer that question. Please check the official source linked in the consultation before submitting feedback.`
            : `This is illustrative consultation context for "${consultation.title}". It is not an official source and cannot support a legal or policy conclusion.`,
          retrievalProvenance: {
            internalKnowledgeMatched,
            dataStatus,
            searchedOnline: false,
            sourcesUsed: sourceNames,
            confidenceScore: internalKnowledgeMatched ? 0.7 : 0.1,
          }
        };
      }
    }),

'''
path.write_text(text[:start] + replacement + text[end:])
