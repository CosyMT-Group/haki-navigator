import { eq, inArray } from "drizzle-orm";
import {
  civicEngagementIndex,
  civicPolls,
  civicSurveys,
  civicHearings,
  civicPetitions,
  consultations,
  civicResearchProjects,
} from "../../drizzle/schema";
import type { getDb } from "../db";

type DatabaseClient = NonNullable<Awaited<ReturnType<typeof getDb>>>;

export interface EngagementIndexEntry {
  domainType: "poll" | "survey" | "consultation" | "hearing" | "petition" | "research";
  domainEntityId: number;
  organizationId?: number | null;
  title: string;
  slug: string;
  status: string;
  county?: string | null;
  jurisdiction?: string | null;
  category?: string | null;
  participationClosesAt?: Date | null;
}

/**
 * Upserts a denormalized read-side pointer into civic_engagement_index.
 * Every domain mutation (publish, open, schedule, close, archive) calls this
 * so the shared cross-domain discovery layer stays synchronized with canonical truth.
 */
export async function upsertEngagementIndex(
  db: DatabaseClient,
  entry: EngagementIndexEntry,
) {
  await db
    .insert(civicEngagementIndex)
    .values({
      domainType: entry.domainType,
      domainEntityId: entry.domainEntityId,
      organizationId: entry.organizationId ?? null,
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

/**
 * Synchronizes all existing domain records across all six CIPE domains into
 * civic_engagement_index, guaranteeing that existing databases or seeded environments
 * populate the shared discovery layer honestly without gaps.
 */
export async function syncAllCivicRecordsToIndex(db: DatabaseClient) {
  const counts: Record<string, number> = {
    poll: 0,
    survey: 0,
    consultation: 0,
    hearing: 0,
    petition: 0,
    research: 0,
  };

  // 1. POLLS: Active or closed polls (exclude drafts)
  const activePolls = await db
    .select()
    .from(civicPolls)
    .where(inArray(civicPolls.status, ["active", "closed"]));
  for (const p of activePolls) {
    await upsertEngagementIndex(db, {
      domainType: "poll",
      domainEntityId: p.id,
      organizationId: p.organizationId,
      title: p.title,
      slug: p.slug,
      status: p.status,
      category: p.category,
      participationClosesAt: p.closingDate,
    });
    counts.poll += 1;
  }

  // 2. SURVEYS: Open or closed surveys (exclude drafts)
  const activeSurveys = await db
    .select()
    .from(civicSurveys)
    .where(inArray(civicSurveys.status, ["open", "closed"]));
  for (const s of activeSurveys) {
    await upsertEngagementIndex(db, {
      domainType: "survey",
      domainEntityId: s.id,
      organizationId: s.organizationId,
      title: s.title,
      slug: s.slug,
      status: s.status,
      county: s.county,
      jurisdiction: s.jurisdiction,
      category: s.category,
    });
    counts.survey += 1;
  }

  // 3. HEARINGS: Scheduled, open, or held hearings
  const activeHearings = await db
    .select()
    .from(civicHearings)
    .where(inArray(civicHearings.status, ["scheduled", "registration_open", "registration_closed", "held", "minutes_published"]));
  for (const h of activeHearings) {
    await upsertEngagementIndex(db, {
      domainType: "hearing",
      domainEntityId: h.id,
      organizationId: h.organizationId,
      title: h.title,
      slug: h.slug,
      status: h.status,
      county: h.county,
      jurisdiction: h.jurisdiction,
      participationClosesAt: h.registrationClosesAt ?? h.scheduledStart,
    });
    counts.hearing += 1;
  }

  // 4. PETITIONS: Collecting or threshold_met petitions (exclude drafts)
  const activePetitions = await db
    .select()
    .from(civicPetitions)
    .where(inArray(civicPetitions.status, ["collecting", "threshold_met", "submitted_to_body", "responded"]));
  for (const pt of activePetitions) {
    await upsertEngagementIndex(db, {
      domainType: "petition",
      domainEntityId: pt.id,
      organizationId: pt.sponsoringOrganizationId,
      title: pt.title,
      slug: pt.slug,
      status: pt.status,
      county: pt.county,
      jurisdiction: pt.jurisdiction,
      category: pt.category,
    });
    counts.petition += 1;
  }

  // 5. CONSULTATIONS: Open official consultations
  const openConsultations = await db
    .select()
    .from(consultations)
    .where(inArray(consultations.status, ["open", "closed"]));
  for (const c of openConsultations) {
    await upsertEngagementIndex(db, {
      domainType: "consultation",
      domainEntityId: c.id,
      organizationId: c.organizationId,
      title: c.title,
      slug: c.slug,
      status: c.status,
      jurisdiction: c.jurisdiction,
      category: c.category,
      participationClosesAt: c.collectionWindowEnd,
    });
    counts.consultation += 1;
  }

  // 6. RESEARCH: Published research projects
  const publishedResearch = await db
    .select()
    .from(civicResearchProjects)
    .where(eq(civicResearchProjects.publicationStatus, "published"));
  for (const r of publishedResearch) {
    await upsertEngagementIndex(db, {
      domainType: "research",
      domainEntityId: r.id,
      organizationId: r.organizationId,
      title: r.title,
      slug: `${r.topicSlug}-${r.id}`,
      status: "published",
      jurisdiction: "KE",
      category: "Civic Research",
    });
    counts.research += 1;
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { total, counts };
}
