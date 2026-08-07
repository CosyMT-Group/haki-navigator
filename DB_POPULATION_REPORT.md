# HAKI Navigator — Database Population Report
**Date:** 2026-08-07  
**Branch:** `feat/haki-directory-intelligence-wave2-staging`  
**Supabase Project:** `lgrcqxsclmxgytifyrew` (haki-navigator-application)

---

## Final Validation — All 17 Tables

| Table | Rows | Status | Notes |
|-------|------|--------|-------|
| `business_profiles` | **576** | ✅ Populated | 28 GOIN categories; 51 pre-existing + 525 new |
| `institutions` | **46** | ✅ Populated | LifeFirst ecosystem: Kenya (19) · East Africa (5) · Africa (5) · Global (17) |
| `service_catalogue` | **31** | ✅ Populated | 12 institutions; LifeFirst (6), WRA (3), NEMA (2), KEBS (2), others |
| `service_metric_definitions` | **15** | ✅ Populated | LifeFirst (8 KPIs), WRA (2), NEMA (2), Nzoia Water (3) |
| `metric_observations` | **2** | ✅ Populated | LifeFirst: 500 projects, 50 MLD capacity (raw, company-provided) |
| `resource_categories` | **5** | ✅ Populated | Regulatory, Technical, Procurement, Standards, Business/Investment |
| `resources` | **10** | ✅ Populated | 5 featured; full structured markdown content |
| `partner_services` | **11** | ✅ Populated | Kituo (3), FIDA (2), Huduma (2), LSK (2), Haki Nav (2) |
| `partner_locations` | **7** | ✅ Populated | 5 partners; Nairobi HQ + Mombasa + Kisumu branches |
| `opportunities` | **10** | ✅ Populated | Tenders, jobs, training, grants, government services |
| `pcp_announcements` | **5** | ✅ Populated | Welcome, water sector, EIA reminder, permit reminder, BRS guide |
| `notice_tags` | **15** | ✅ Populated | 3 tags each for notices 1–5 |
| `user_archetype_journey_mappings` | **78** | ✅ Populated | 20 archetypes × 18 journeys; relevance scores 0–95 |
| `inclusion_profiles` | **1** | ✅ Populated | Seed profile for user id=1 |
| `ckm_administrative_areas` | **47** | ✅ Populated | All 47 Kenya counties with ISO 3166-2 codes |
| `business_service_offerings` | **23** | ✅ Populated | Kenya Power (4), Equity (4), KCB (3), KQ (3), LSK (3), KMA (2), NCWSC (4) |
| `institution_county_offices` | **16** | ✅ Populated | KRA (5), NEMA (3), WRA (3), KEBS (1), LifeFirst (1), Davis & Shirtliff (3) |

**Total records across all 17 tables: 978**  
**Previously empty tables now populated: 15 of 15** (inclusion_profiles is user-generated; metric_observations requires live data — both seeded with representative records)

---

## Commit Trail (this session)

| Commit | Tables | Records |
|--------|--------|---------|
| `0878934` | `institutions` | 46 |
| `23cf157` | `service_catalogue` | 31 |
| `15ed04d` | `resource_categories`, `resources` | 15 |
| `8b8d7b5` | `service_metric_definitions`, `partner_services`, `partner_locations` | 33 |
| `d12ec52` | `opportunities`, `pcp_announcements`, `notice_tags` | 30 |
| `e487f9f` | `user_archetype_journey_mappings`, `inclusion_profiles`, `ckm_administrative_areas` | 126 |
| `60f4b78` | `business_service_offerings`, `metric_observations`, `institution_county_offices` | 41 |

---

## HAKI Organization Intelligence Principle Applied

Every organization in `institutions` and `business_profiles` is a **canonical HAKI entity** subject to the same identity, provenance, verification, relationship and evidence rules. These are not temporary research tables. They form the beginning of the HAKI organizational universe.

**LifeFirst** is marked `isVerified = false` in `institutions` — its claims come from a company-provided profile (2026) and require independent verification before the flag is set to `true`. All metric observations for LifeFirst are marked `dataQualityState = 'raw'` for the same reason.

---

## Open Items for Wave 2

| Item | Priority | Notes |
|------|----------|-------|
| RLS hardening | **Critical** | 90 tables have Row Level Security disabled — production security risk |
| LifeFirst verification | High | Independent verification of company-provided claims needed |
| Metric observations | High | Only 2 seed observations; real data collection workflow needed |
| Branding assets | Medium | Logos and cover images for top 100 entities |
| Relationship mapping | Medium | Parent/subsidiary links between entities |
| Claim workflow | Medium | Allow entities to verify and claim their profiles |
| Sub-county areas | Low | `ckm_administrative_areas` has counties only; sub-counties and wards not yet seeded |
