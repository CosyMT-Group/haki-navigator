# HAKI Navigator — Post-Population Integrity Report
**Date:** 2026-08-07  
**Branch:** `feat/haki-directory-intelligence-wave2-staging`  
**Supabase Project:** `lgrcqxsclmxgytifyrew`

---

## FK Integrity Check Results — 11/11 PASS

| Check | Relationship | Orphans | Result |
|-------|-------------|---------|--------|
| 1 | `service_catalogue` → `institutions` | 0 | ✅ PASS |
| 2 | `service_metric_definitions` → `institutions` | 0 | ✅ PASS |
| 3 | `metric_observations` → `service_metric_definitions` | 0 | ✅ PASS |
| 4 | `partner_services` → `service_partners` | 0 | ✅ PASS |
| 5 | `partner_locations` → `service_partners` | 0 | ✅ PASS |
| 6 | `resources` → `resource_categories` | 0 | ✅ PASS |
| 7 | `notice_tags` → `notices` | 0 | ✅ PASS |
| 8 | `user_archetype_journey_mappings` → `user_archetypes` | 0 | ✅ PASS |
| 9 | `user_archetype_journey_mappings` → `journey_templates` | 0 | ✅ PASS |
| 10 | `inclusion_profiles` → `users` | 0 | ✅ PASS |
| 11 | `business_service_offerings` → `business_profiles` | 0 | ✅ PASS |

**Zero orphaned records across all 11 FK relationships.**

---

## Competitor Gap Fix — Water Sector Added to business_profiles

The following 37 water-sector entities existed in `institutions` but were missing from `business_profiles`. They have now been added as canonical HAKI entities in both tables, consistent with the GOIN architecture principle that all discovered organizations must be real canonical entities.

### Kenya (14 entities)
| Name | Slug | Category |
|------|------|----------|
| Davis & Shirtliff | `davis-shirtliff-kenya` | Water & Energy Solutions |
| Grundfos Kenya | `grundfos-kenya-bp` | Water Treatment Equipment |
| Xylem Water Solutions Kenya | `xylem-water-solutions-kenya-bp` | Water Treatment Equipment |
| Aqua-Treat Technologies Kenya | `aqua-treat-technologies-kenya-bp` | Water Treatment |
| Waterlab Kenya | `waterlab-kenya-bp` | Water Testing & Treatment |
| Aqua Clara Kenya | `aqua-clara-kenya-bp` | Community Water Solutions |
| Pentair Kenya | `pentair-kenya-bp` | Water Treatment Equipment |
| Veolia Water Technologies Kenya | `veolia-water-technologies-kenya-bp` | Water Treatment |
| Suez Water Technologies Kenya | `suez-water-technologies-kenya-bp` | Water Treatment |
| Watergen Kenya | `watergen-kenya-bp` | Atmospheric Water Generation |
| Water Resources Authority | `water-resources-authority-kenya-bp` | Government — Water Regulation |
| Kenya Water Institute | `kenya-water-institute-bp` | Research & Training |
| Water Services Providers Association Kenya | `water-services-providers-association-kenya-bp` | Industry Association |
| Kenya Water and Sanitation Civil Society Network | `kenya-water-sanitation-civil-society-network-bp` | Civil Society |

### East Africa (2 entities)
| Name | Slug | Category |
|------|------|----------|
| Aqua-Tech East Africa | `aqua-tech-east-africa-bp` | Water Treatment |
| Chloride Exide East Africa | `chloride-exide-east-africa-bp` | Water & Energy Solutions |

### Africa (3 entities)
| Name | Slug | Category |
|------|------|----------|
| Watericon South Africa | `watericon-south-africa-bp` | Water Treatment Engineering |
| Africa Water Works | `africa-water-works-bp` | Water Infrastructure |
| Water & Sanitation for the Urban Poor | `wsup-africa-bp` | Water & Sanitation NGO |

### Global (17 entities)
| Name | Slug | Category |
|------|------|----------|
| Veolia Environnement SA | `veolia-environnement-sa-bp` | Water & Environmental Services |
| Xylem Inc | `xylem-inc-bp` | Water Technology |
| Pentair PLC | `pentair-plc-bp` | Water Treatment |
| Grundfos AS | `grundfos-as-bp` | Pump & Water Technology |
| Aecom Technology Corporation | `aecom-technology-corporation-bp` | Engineering & Infrastructure |
| Black & Veatch | `black-and-veatch-bp` | Engineering & Construction |
| Jacobs Engineering Group | `jacobs-engineering-group-bp` | Engineering & Technology |
| SUEZ SA | `suez-sa-bp` | Water & Waste Management |
| Evoqua Water Technologies | `evoqua-water-technologies-bp` | Water Treatment |
| IDE Technologies | `ide-technologies-bp` | Desalination & Water Treatment |
| Kurita Water Industries | `kurita-water-industries-bp` | Water Treatment Chemicals & Systems |
| Toray Industries Water Treatment | `toray-industries-water-treatment-bp` | Water Treatment Membranes |
| DuPont Water Solutions | `dupont-water-solutions-bp` | Water Filtration & Membranes |
| Pall Corporation | `pall-corporation-bp` | Filtration & Separation |
| Siemens Water Technologies | `siemens-water-technologies-bp` | Water Automation & SCADA |
| Schneider Electric Water Solutions | `schneider-electric-water-solutions-bp` | Water Automation & Energy Management |
| Hach Company | `hach-company-bp` | Water Quality Analysis |

### Anchor Entity (1)
| Name | Slug | verificationStatus |
|------|------|--------------------|
| LifeFirst Concepts & Technologies | `lifefirst-concepts-technologies-bp` | `unverified` — company-provided claims |

---

## Final Database State

| Table | Rows |
|-------|------|
| `business_profiles` | **613** |
| `institutions` | 46 |
| `service_catalogue` | 31 |
| `service_metric_definitions` | 15 |
| `metric_observations` | 2 |
| `resource_categories` | 5 |
| `resources` | 10 |
| `partner_services` | 11 |
| `partner_locations` | 7 |
| `opportunities` | 10 |
| `pcp_announcements` | 5 |
| `notice_tags` | 15 |
| `user_archetype_journey_mappings` | 78 |
| `inclusion_profiles` | 1 |
| `ckm_administrative_areas` | 47 |
| `business_service_offerings` | 23 |
| `institution_county_offices` | 16 |
| **TOTAL** | **1,015** |
