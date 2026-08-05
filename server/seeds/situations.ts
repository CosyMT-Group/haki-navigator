import { getDb } from "../db";
import {
  ckmKnowledgeArticles,
  humanIntents,
  humanIntentMappings,
  nationalRelationshipGraph,
  journeyTemplates,
  journeyNodes,
} from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { CANONICAL_SITUATIONS, type CanonicalSituation } from "../../shared/situations";

export async function seedSituations(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.warn("[SeedSituations] Database unavailable, skipping situation seed.");
    return;
  }

  console.log("[SeedSituations] Seeding Constitutional Situation Intelligence Layer...");

  try {
    // 1. Seed Knowledge Articles for Situations
    for (const sit of CANONICAL_SITUATIONS) {
      const [existingArt] = await db
        .select()
        .from(ckmKnowledgeArticles)
        .where(eq(ckmKnowledgeArticles.slug, sit.slug))
        .limit(1);

      const htmlBody = `
        <div class="situation-article">
          <h3>${sit.title}</h3>
          <p class="lead">${sit.description}</p>
          <h4>Constitutional Guarantees</h4>
          <ul>
            ${sit.constitutionalArticles
              .map(
                (a) =>
                  `<li><strong>Article ${a.articleNumber} (${a.title}):</strong> ${a.summary} <em>${a.whyRelevant}</em></li>`
              )
              .join("")}
          </ul>
          <h4>Statutory Law & Regulations</h4>
          <ul>
            ${sit.supportingLaws
              .map(
                (l) =>
                  `<li><strong>${l.title} (${l.citation}):</strong> ${l.summary}</li>`
              )
              .join("")}
          </ul>
          <h4>Immediate Actions</h4>
          <ol>
            ${sit.immediateActions.map((act) => `<li>${act}</li>`).join("")}
          </ol>
          <h4>Recommended Evidence Checklist</h4>
          <ul>
            ${sit.recommendedEvidence.map((ev) => `<li>${ev}</li>`).join("")}
          </ul>
          <h4>Available Remedies</h4>
          <ul>
            ${sit.availableRemedies.map((rem) => `<li>${rem}</li>`).join("")}
          </ul>
        </div>
      `;

      if (!existingArt) {
        await db.insert(ckmKnowledgeArticles).values({
          slug: sit.slug,
          jurisdictionCode: "KE",
          title: sit.title,
          summary: sit.description,
          body: htmlBody,
          plainLanguageVersion: sit.plainLanguageSummary,
          verificationStatus: "verified",
          lastVerifiedAt: new Date("2026-03-01"),
          isActive: true,
          metadata: {
            category: sit.category,
            severityLevel: sit.severityLevel,
            keywords: sit.keywords,
            alternativeCitizenWording: sit.alternativeCitizenWording,
            commonSearchPhrases: sit.commonSearchPhrases,
            humanIntentSlug: sit.humanIntentSlug,
            journeySlug: sit.journeySlug,
            constitutionalArticles: sit.constitutionalArticles,
            supportingLaws: sit.supportingLaws,
            responsibleInstitutions: sit.responsibleInstitutions,
            availableRemedies: sit.availableRemedies,
            immediateActions: sit.immediateActions,
            recommendedEvidence: sit.recommendedEvidence,
          },
        });
      }
    }

    // 2. Seed Human Intents for Situations
    for (const sit of CANONICAL_SITUATIONS) {
      const [existingIntent] = await db
        .select()
        .from(humanIntents)
        .where(eq(humanIntents.slug, sit.humanIntentSlug))
        .limit(1);

      let intentId = existingIntent?.id;

      if (!existingIntent) {
        const [inserted] = await db
          .insert(humanIntents)
          .values({
            slug: sit.humanIntentSlug,
            canonicalSlug: `intent-${sit.humanIntentSlug}`,
            label: sit.title,
            category: sit.category,
            description: sit.description,
            intentType: sit.severityLevel === "critical_emergency" ? "emergency" : "reporting",
            intentStatus: "active",
            priority: sit.severityLevel === "critical_emergency" ? 100 : 75,
            primaryCategorySlug: sit.category,
            keywords: sit.keywords,
            synonyms: sit.alternativeCitizenWording,
            aliases: sit.commonSearchPhrases,
            naturalLanguagePhrases: sit.alternativeCitizenWording,
            confidenceThreshold: 0.75,
            searchPriority: sit.severityLevel === "critical_emergency" ? 100 : 80,
            boostScore: 1.5,
            popularityScore: 90,
            candidateJourneySlugs: [sit.journeySlug],
            candidateKnowledgeSlugs: [sit.slug],
            candidateInstitutionKeys: sit.responsibleInstitutions.map((i) => i.acronym || i.name),
            searchTerms: [...sit.keywords, ...sit.alternativeCitizenWording],
            taxonomyCategorySlug: sit.category,
            lifecycleStatus: "active",
            coverageStatus: "configured",
            isActive: true,
          })
          .returning();
        intentId = inserted?.id;
      }

      if (intentId) {
        // Seed Intent Mappings (Knowledge mapping)
        const [existingMap] = await db
          .select()
          .from(humanIntentMappings)
          .where(
            and(
              eq(humanIntentMappings.intentId, intentId),
              eq(humanIntentMappings.targetType, "knowledge")
            )
          )
          .limit(1);

        if (!existingMap) {
          await db.insert(humanIntentMappings).values({
            intentId,
            targetType: "knowledge",
            selector: { slug: sit.slug, title: sit.title, relevanceScore: 1.0 },
            coverageStatus: "configured",
            isRequired: true,
            sortOrder: 1,
          });
        }
      }
    }

    // 3. Seed Specialized Situation Journey Templates if missing
    const SITUATION_JOURNEY_TEMPLATES = [
      {
        slug: "landlord-eviction-dispute",
        title: "Handle Unlawful Landlord Eviction & Rent Restriction Filing",
        domain: "tenancy-housing",
        situationTriggers: ["landlord eviction", "locked out of house", "rent restriction tribunal", "distress for rent"],
        description: "Step-by-step guidance to secure police occurrence book entry, file urgent Rent Restriction Tribunal injunction, and prevent unlawful lockout or property seizure.",
        jurisdiction: "KE",
        estimatedDays: 3,
        complexity: "moderate",
        tags: ["landlord", "eviction", "rrt", "housing-rights"],
        nodes: [
          {
            stepNumber: 1,
            title: "Report Illegal Lockout at Nearest Police Station",
            description: "Do not resort to violence. Visit the station duty desk to report illegal lockout/demolition and secure an Occurrence Book (OB) number slip.",
            institution: "National Police Service (Sub-County Station)",
            institutionType: "government",
            requiredDocuments: ["National ID Card", "Tenancy Agreement Copy"],
            fees: [{ label: "OB Issuance", amount: "0", currency: "KES" }],
            estimatedDays: 1,
            tips: ["Ensure officer writes details of locked doors, thrown goods, or cutoff water/power."],
          },
          {
            stepNumber: 2,
            title: "Gather Tenancy Evidence & Rent Payment Receipts",
            description: "Compile proof of tenancy, lease agreement, M-Pesa receipts, eviction notices, and photos of locked doors.",
            institution: "Self Prepared",
            institutionType: "citizen",
            requiredDocuments: ["M-Pesa Rent Statements", "Photos/Videos", "Written Notices"],
            fees: [],
            estimatedDays: 1,
            tips: ["Keep certified bank/M-Pesa statements for the last 6 months."],
          },
          {
            stepNumber: 3,
            title: "File Urgent Injunction Reference at Rent Restriction Tribunal",
            description: "Present your OB slip and evidence at the RRT registry to obtain an urgent restraining order against lockout and harassment.",
            institution: "Rent Restriction Tribunal (RRT)",
            institutionType: "judiciary",
            requiredDocuments: ["RRT Reference Form", "OB Slip", "Evidence Bundle"],
            fees: [{ label: "Filing Fee", amount: "500", currency: "KES" }],
            estimatedDays: 1,
            tips: ["Ask for an ex-parte status quo order preserving your occupation pending hearing."],
          },
        ],
      },
      {
        slug: "arrest-rights-navigation",
        title: "Navigate Police Arrest, Station Cash Bail & IPOA Misconduct Filing",
        domain: "police-criminal-justice",
        situationTriggers: ["police arrest", "detained in cells", "station cash bail", "ipoa complaint"],
        description: "Actionable roadmap for exercising Article 49 rights, securing police station cash bail within 24 hours, and filing IPOA complaints for police abuse.",
        jurisdiction: "KE",
        estimatedDays: 2,
        complexity: "high",
        tags: ["arrest", "article49", "cashbail", "ipoa"],
        nodes: [
          {
            stepNumber: 1,
            title: "Invoke Article 49 Right to Silence & Advocate Phone Call",
            description: "Inform arresting officers you are exercising your right to remain silent and request an immediate phone call to family or legal representative.",
            institution: "Sub-County Police Station Desk",
            institutionType: "government",
            requiredDocuments: ["National ID (if remembered)"],
            fees: [],
            estimatedDays: 1,
            tips: ["Do not sign statements without reading or having an advocate present."],
          },
          {
            stepNumber: 2,
            title: "Apply for Police Station Cash Bail / Free Bond",
            description: "Under Section 36 of Criminal Procedure Code, request station cash bail or free bond before 24 hours elapse.",
            institution: "Station Commander (OCS) Desk",
            institutionType: "government",
            requiredDocuments: ["National ID", "Bail Guarantor Details"],
            fees: [{ label: "Police Cash Bail", amount: "Varies", currency: "KES" }],
            estimatedDays: 1,
            tips: ["Ensure you receive an official government receipt (Form P8) for any cash bail paid."],
          },
          {
            stepNumber: 3,
            title: "Lodge IPOA Misconduct Complaint (If Abused or Detained >24hrs)",
            description: "If subjected to torture, extortion, or detained past 24 hours without court, report officers to Independent Policing Oversight Authority.",
            institution: "Independent Policing Oversight Authority (IPOA)",
            institutionType: "oversight",
            requiredDocuments: ["OB Number", "P3 Form (if injured)", "Officer Names/Badges"],
            fees: [{ label: "IPOA Filing", amount: "0", currency: "KES" }],
            estimatedDays: 1,
            tips: ["Call IPOA toll-free 1559 to record complaint."],
          },
        ],
      },
      {
        slug: "emergency-health-refusal-recourse",
        title: "Enforce Emergency Medical Care Rights & KMPDC Complaint",
        domain: "healthcare-emergencies",
        situationTriggers: ["hospital refused care", "emergency treatment", "hospital detention", "kmpdc complaint"],
        description: "Emergency protocol for enforcing Article 43(2) rights, securing immediate treatment, and reporting hospital non-compliance.",
        jurisdiction: "KE",
        estimatedDays: 1,
        complexity: "high",
        tags: ["emergency", "health", "article43", "kmpdc"],
        nodes: [
          {
            stepNumber: 1,
            title: "Demand Emergency Stabilization under Article 43(2) & Health Act",
            description: "Inform receiving clinical officer and administration that emergency care cannot be delayed over cash deposit.",
            institution: "Hospital Emergency Unit Desk",
            institutionType: "healthcare",
            requiredDocuments: ["Patient ID / SHA Membership (if available)"],
            fees: [{ label: "Emergency Stabilization Deposit", amount: "0", currency: "KES" }],
            estimatedDays: 1,
            tips: ["Cite Section 7 of the Health Act 2017."],
          },
          {
            stepNumber: 2,
            title: "Contact Ministry of Health & KMPDC Emergency Hotline",
            description: "If hospital refuses, call KMPDC emergency line (0720 771411) or MoH hotline (0800 720601).",
            institution: "Kenya Medical Practitioners & Dentists Council",
            institutionType: "regulatory",
            requiredDocuments: ["Hospital Name", "Doctor/Nurse Name"],
            fees: [],
            estimatedDays: 1,
            tips: ["Log date, time, and staff names who refused care."],
          },
        ],
      },
      {
        slug: "labour-dispute-resolution",
        title: "Resolve Unpaid Wages & Unfair Termination at County Labour Office",
        domain: "employment-labour",
        situationTriggers: ["unpaid salary", "unfair termination", "labour office complaint", "elrc court"],
        description: "Step-by-step roadmap to issue formal demand letter, conciliate at County Labour Office, and recover wage arrears.",
        jurisdiction: "KE",
        estimatedDays: 14,
        complexity: "moderate",
        tags: ["employment", "unpaid-salary", "labour-office", "elrc"],
        nodes: [
          {
            stepNumber: 1,
            title: "Issue 7-Day Written Demand Letter to Employer",
            description: "Send formal written notice detailing outstanding wages, notice pay, leave arrears, and requesting full settlement.",
            institution: "Employer HR / Management",
            institutionType: "private",
            requiredDocuments: ["Employment Contract", "Payslips", "Calculation Breakdown"],
            fees: [],
            estimatedDays: 7,
            tips: ["Send via registered mail or demand receiving copy stamp."],
          },
          {
            stepNumber: 2,
            title: "Lodge Labour Grievance at County Labour Office",
            description: "If employer fails to pay, present your case to the County Labour Officer for conciliation under Employment Act 2007.",
            institution: "County Labour Office",
            institutionType: "government",
            requiredDocuments: ["Demand Letter Copy", "Contract", "Payslips", "ID"],
            fees: [{ label: "Conciliation Filing", amount: "0", currency: "KES" }],
            estimatedDays: 7,
            tips: ["Labour Officer conciliation is free of charge."],
          },
        ],
      },
      {
        slug: "caj-ombudsman-maladministration",
        title: "File Maladministration Complaint with CAJ Ombudsman",
        domain: "public-services-governance",
        situationTriggers: ["ombudsman complaint", "caj", "government service refused", "certificate withheld"],
        description: "Guide to filing formal complaint with the Ombudsman for delayed passports, withheld certificates, or refused services.",
        jurisdiction: "KE",
        estimatedDays: 14,
        complexity: "simple",
        tags: ["caj", "ombudsman", "article47", "governance"],
        nodes: [
          {
            stepNumber: 1,
            title: "Gather Written Proof of Application & Delay",
            description: "Compile application receipts, eCitizen reference, and correspondences showing refusal or undue delay.",
            institution: "Self Prepared",
            institutionType: "citizen",
            requiredDocuments: ["eCitizen Receipt", "Application Copy", "Written Reminders"],
            fees: [],
            estimatedDays: 1,
            tips: ["Include Article 47 request for reasons letter if sent."],
          },
          {
            stepNumber: 2,
            title: "Submit Online or In-Person Complaint to CAJ",
            description: "Lodge grievance on CAJ Ombudsman portal (complain@ombudsman.go.ke or toll-free 0800 221349).",
            institution: "Commission on Administrative Justice (CAJ)",
            institutionType: "oversight",
            requiredDocuments: ["CAJ Complaint Form", "Evidence Bundle"],
            fees: [{ label: "Ombudsman Filing", amount: "0", currency: "KES" }],
            estimatedDays: 14,
            tips: ["CAJ will issue a tracking case number within 48 hours."],
          },
        ],
      },
    ];

    for (const t of SITUATION_JOURNEY_TEMPLATES) {
      const [existingT] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.slug, t.slug))
        .limit(1);

      let templateId = existingT?.id;

      if (!existingT) {
        const [inserted] = await db
          .insert(journeyTemplates)
          .values({
            slug: t.slug,
            title: t.title,
            domain: t.domain,
            situationTriggers: t.situationTriggers,
            description: t.description,
            jurisdiction: t.jurisdiction,
            estimatedDays: t.estimatedDays,
            complexity: t.complexity,
            tags: t.tags,
            isActive: true,
            lastVerifiedAt: new Date("2026-03-01"),
            verifiedBy: "HAKI Navigator Phase 3 Audit",
          })
          .returning();
        templateId = inserted?.id;
      }

      if (templateId) {
        for (const n of t.nodes) {
          const [existingNode] = await db
            .select()
            .from(journeyNodes)
            .where(
              and(
                eq(journeyNodes.templateId, templateId),
                eq(journeyNodes.stepNumber, n.stepNumber)
              )
            )
            .limit(1);

          if (!existingNode) {
            await db.insert(journeyNodes).values({
              templateId,
              stepNumber: n.stepNumber,
              title: n.title,
              description: n.description,
              institution: n.institution,
              institutionType: n.institutionType,
              requiredDocuments: n.requiredDocuments,
              fees: n.fees,
              estimatedDays: n.estimatedDays,
              tips: n.tips || [],
            });
          }
        }
      }
    }

    // 4. Seed National Relationship Graph Entries
    for (const sit of CANONICAL_SITUATIONS) {
      const primaryArt = sit.constitutionalArticles[0];
      const primaryLawSlug = primaryArt
        ? `constitution-art-${primaryArt.articleNumber}`
        : "constitution-of-kenya-2010";
      const primaryInst = sit.responsibleInstitutions[0]?.acronym || sit.responsibleInstitutions[0]?.name || "NPS";
      const primarySvc = sit.availableServices[0]?.slug || "general-legal-advisory";

      const [existingGraph] = await db
        .select()
        .from(nationalRelationshipGraph)
        .where(
          and(
            eq(nationalRelationshipGraph.intentSlug, sit.humanIntentSlug),
            eq(nationalRelationshipGraph.journeySlug, sit.journeySlug)
          )
        )
        .limit(1);

      if (!existingGraph) {
        await db.insert(nationalRelationshipGraph).values({
          intentSlug: sit.humanIntentSlug,
          lifeEventSlug: sit.applicableLifeEvent,
          serviceSlug: primarySvc,
          journeySlug: sit.journeySlug,
          institutionKey: primaryInst,
          lawSlug: primaryLawSlug,
          aiGuidancePrompt: `Citizen situation: ${sit.title}. Applicable Constitutional Article: ${primaryArt?.articleNumber || 47}. Immediate Guidance: ${sit.plainLanguageSummary}`,
          analyticsEvent: `situation_matched_${sit.slug.replace(/-/g, "_")}`,
          offlineBundleKey: `offline-bundle-${sit.slug}`,
          graphVersion: "1.5.0",
        });
      }
    }

    console.log("[SeedSituations] Constitutional Situation Intelligence Layer seeded successfully.");
  } catch (err: any) {
    console.warn("[SeedSituations] Error during situation seeding:", err.message);
  }
}
