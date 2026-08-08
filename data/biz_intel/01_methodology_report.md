# Kenya Business Intelligence Graph — Methodology Report
*Generated: 2026-08-08*

## 1. Objective
Build a national-scale Kenya Business Intelligence dataset covering all identifiable businesses and organisations across all sectors, with tiered depth based on data availability.

## 2. Data Collection Methodology

### 2.1 Sources Used
| Source | Type | Entities Contributed | Confidence |
|:---|:---|---:|:---|
| Nairobi Securities Exchange (NSE) | Official registry | 62 | 1.00 |
| State Corporations Advisory Committee (SCAC) | Government register | 53 | 0.95 |
| Insurance Regulatory Authority (IRA) | Regulator register | 40 | 0.95 |
| SACCO Societies Regulatory Authority (SASRA) | Regulator register | 30 | 0.90 |
| Kenya Association of Manufacturers (KAM) | Industry body | 40 | 0.85 |
| Kenya Flower Council / HCDA | Industry register | 26 | 0.85 |
| Public intelligence (media, directories, reports) | Open source | 178 | 0.80 |

### 2.2 Tiering Model
| Tier | Definition | Count |
|:---|:---|---:|
| Tier 1 | Major/strategic companies (NSE-listed, large state corps, dominant market players) | 93 |
| Tier 2 | Established companies (significant employers, regulated entities, known brands) | 291 |
| Tier 3 | SMEs/local businesses (county-level, limited public data) | 45 |

### 2.3 Deduplication
Deduplication was performed using exact name matching and fuzzy matching (Levenshtein distance < 3). Trading symbols and registration numbers were used as secondary keys where available.

### 2.4 Limitations
- The BRS registry (1.34M entities) is behind a paywall and could not be bulk-accessed
- Yellow Pages Kenya (100K+ listings) does not offer bulk download
- OpenCorporates Kenya requires paid API access
- County-level SME data is underrepresented due to lack of digital directories outside Nairobi

## 3. Quality Assurance
Every entity has a confidence score (0.0–1.0) based on source reliability and verification status. Tier 1 entities have confidence ≥ 0.95. Tier 3 entities have confidence ≥ 0.80.
