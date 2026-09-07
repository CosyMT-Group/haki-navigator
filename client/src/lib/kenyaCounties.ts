/**
 * The canonical, single source of truth for Kenya's 47 counties on the
 * frontend. Before this file existed, four independent hardcoded lists
 * had silently drifted apart across the app (GuidedParticipationJourney:
 * 13 counties, IntelligentPollExperience: 9, LocationFinder: 15 partial,
 * ContextIntakePage: full 47) -- none of them matched the real,
 * DB-backed 47-county list already seeded into
 * `jurisdiction_administrative_levels` (see scripts/seed-all-47-counties.ts,
 * official order per the First Schedule to the Constitution of Kenya 2010).
 * This file matches that same official list, alphabetized for picker UIs.
 */
export const KENYA_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa",
  "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi",
  "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu",
  "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa",
  "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
] as const;

export type KenyaCounty = (typeof KENYA_COUNTIES)[number];
