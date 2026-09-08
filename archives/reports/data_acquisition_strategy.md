# Document 2: Data Acquisition Strategy

## 1. Overview

The Data Acquisition Strategy defines the exact methods, update frequencies, and validation protocols used to ingest real-world data into the Haki Navigator database. No fictional data is permitted.

## 2. Acquisition Matrix

| Dataset | Source | Method | Update Frequency | Validation Method |
| :--- | :--- | :--- | :--- | :--- |
| **ISO Countries & Regions** | UN Statistics Division (UNSD) | API Pull / CSV Ingestion | Annually | ISO 3166 checksum validation |
| **Kenya Administrative Boundaries** | KNBS (Kenya National Bureau of Statistics) | GeoJSON parsing | Post-Census (Decennial) | Spatial validation (Point-in-Polygon) |
| **Government Ministries** | Office of the President / eCitizen | Web Scraping / Manual Audit | Post-Cabinet Reshuffle | Cross-reference with Executive Orders |
| **State Corporations** | SCAC Register | PDF Extraction (OCR) | Annually | Verification against State Law Office |
| **Health Facilities** | KMHFL API | REST API Integration | Monthly | KMHFL ID validation |
| **Educational Institutions** | Ministry of Education / CUE | CSV Upload | Bi-annually | Accreditation ID validation |
| **Public Services Catalogue** | eCitizen Portal / BRS / KRA | API / Manual Audit | Quarterly | Service Charter alignment |
| **Legal Acts & Regulations** | eKLR (Kenya Law Reports) | XML/JSON API Parsing | Weekly | Citation format parsing |

## 3. Methodological Details

### 3.1. REST API Integration
For dynamic datasets like the Kenya Master Health Facility List (KMHFL) or the Central Bank of Kenya (CBK) exchange rates, direct API integrations are preferred. A dedicated data pipeline service (built in Node.js) will poll these APIs, map the JSON payloads to the UAC schema, and execute upserts.

### 3.2. PDF Extraction & OCR
Many government registries (e.g., list of accredited universities by CUE, or gazetted fees) are only published as PDFs. The strategy employs AI-assisted OCR (e.g., AWS Textract or open-source alternatives) combined with regex parsing to convert these tables into structured CSVs before SQL generation.

### 3.3. Web Scraping
For portals lacking public APIs (e.g., specific county government service pages), structured web scraping using headless browsers will extract service names, required documents, and fees. This data must pass through a human-in-the-loop (HITL) or LLM validation step to catch layout changes.

### 3.4. Spatial Data Processing
Geographic data (counties, subcounties, wards) sourced from KNBS or GADM in GeoJSON/Shapefile format will be processed using `ogr2ogr` or PostGIS `ST_GeomFromGeoJSON` to populate the `boundary` and `centroid` columns in the `loc_jurisdictions` table.

## 4. Confidence Scoring

Every ingested record will be assigned a `confidence_score` (0.0 to 1.0) and a `verification_status`.
*   **1.0 (Verified):** Direct API pull from primary government source.
*   **0.9 (High):** Clean PDF extraction from official gazette.
*   **0.7 (Medium):** Web scraped data requiring secondary confirmation.
*   **< 0.7 (Low):** Rejected. Data must not enter the production database.
