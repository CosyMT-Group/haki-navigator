# Haki Navigator - Master Data Dictionary

This document describes the master data generated and integrated into the Haki Navigator platform, covering State Corporations, Health Facilities, and Schools.

## 1. State Corporations
- **Source:** Compiled from 2024/2025 government listings and leadership lists.
- **Count:** 280+ entities.
- **Table:** `ckm_organisations`
- **Key Fields:**
  - `slug`: URL-friendly identifier.
  - `name`: Official name of the corporation.
  - `org_type`: Set to 'government'.
  - `verification_status`: Set to 'verified'.

## 2. Health Facilities (KMHFL)
- **Source:** Kenya Master Health Facility List (KMHFL).
- **Count:** 15,000+ facilities.
- **Table:** `ckm_locations`
- **Key Fields:**
  - `location_type`: Set to 'hospital'.
  - `address_county`: The county where the facility is located.
  - `lat/lng`: Geographic coordinates for mapping.
  - `metadata`: JSON object containing facility type, owner, and sub-county details.

## 3. Schools (NEMIS)
- **Source:** National Education Management Information System (NEMIS).
- **Count:** 10,000+ schools.
- **Table:** `ckm_locations`
- **Key Fields:**
  - `location_type`: Set to 'school'.
  - `address_county`: The county where the school is located.
  - `lat/lng`: Geographic coordinates for mapping.
  - `metadata`: JSON object containing education level (Primary/Secondary), status (Public/Private), and zone/ward details.

## Usage Instructions
The data is provided in two formats:
1. **Modular JS Seeds:** Located in `scripts/seed-*.mjs`. Recommended for automated deployments.
2. **SQL Insert Scripts:** Located in `drizzle/seed_*.sql`. Segmented into chunks of 1000 records for direct database insertion.

