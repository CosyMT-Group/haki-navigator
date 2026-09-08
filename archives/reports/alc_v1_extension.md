# Application Layer Constitution (ALC) v1.0 — Additive Extension
*Author: Manus AI (Additive Audit Pass) | Date: 2026-08-08*

This document serves as an additive extension to `alc_v1.md`. It identifies and specifies the missing router contracts, page routes, and component specifications required to support the new domain entities added in `dac_v1_extension.sql`.

## 1. Extended Drizzle ORM Schema Layer

The following namespace schema files must be extended to include the new `dom_` tables:

*   **`16_dom_social.ts` (New):** Maps `dom_social_protection_programmes`, `dom_social_protection_beneficiaries`, `dom_disability_registrations`, `dom_refugee_registrations`.
*   **`17_dom_health_extended.ts` (New):** Maps `dom_mental_health_facilities`, `dom_mental_health_referrals`.
*   **`18_dom_environment.ts` (New):** Maps `dom_water_rights`, `dom_water_quality_records`, `dom_carbon_projects`, `dom_carbon_credit_transactions`, `dom_eia_reports`.
*   **`19_dom_legal_extended.ts` (New):** Maps `dom_labour_disputes`, `dom_employment_contracts`, `dom_probate_cases`, `dom_probate_beneficiaries`, `dom_adoption_cases`.
*   **`20_dom_finance_extended.ts` (New):** Maps `dom_pension_schemes`, `dom_pension_memberships`, `dom_stamp_duty_assessments`.
*   **`21_dom_digital.ts` (New):** Maps `dom_digital_credentials`, `dom_cybersecurity_incidents`.
*   **`22_dom_civic.ts` (New):** Maps `dom_consumer_complaints`, `dom_diaspora_registrations`, `dom_diaspora_remittances`, `dom_citizenship_applications`.
*   **`23_dom_culture.ts` (New):** Maps `dom_sports_federations`, `dom_sports_events`, `dom_athlete_registrations`, `dom_media_organisations`.
*   **`24_dom_education_extended.ts` (New):** Maps `dom_national_examinations`, `dom_exam_results`.

## 2. Extended tRPC Router Contracts

The `domRouter` (Domain Router) must be extended with the following sub-routers to handle the new entities:

### 2.1. `socialProtectionRouter`
*   `listProgrammes`: `publicProcedure.query()` → Returns active social protection programmes.
*   `getProgramme`: `publicProcedure.input(z.string()).query()` → Returns programme details by slug.
*   `myBeneficiaries`: `protectedProcedure.query()` → Returns beneficiary records linked to the current user.

### 2.2. `environmentRouter`
*   `listWaterRights`: `publicProcedure.query()` → Returns active water abstraction permits.
*   `listCarbonProjects`: `publicProcedure.query()` → Returns active carbon offset projects.
*   `listEIAReports`: `publicProcedure.query()` → Returns EIA reports submitted to NEMA.

### 2.3. `legalExtendedRouter`
*   `myLabourDisputes`: `protectedProcedure.query()` → Returns labour disputes filed by the current user.
*   `myProbateCases`: `protectedProcedure.query()` → Returns probate cases where the user is an administrator or executor.
*   `myAdoptionCases`: `protectedProcedure.query()` → Returns adoption cases filed by the current user.

### 2.4. `civicRouter`
*   `myDigitalCredentials`: `protectedProcedure.query()` → Returns digital credentials (e.g., Huduma Namba, digital driving licence) for the current user.
*   `myConsumerComplaints`: `protectedProcedure.query()` → Returns consumer complaints filed by the current user.
*   `myCitizenshipApplications`: `protectedProcedure.query()` → Returns citizenship/naturalization applications for the current user.

### 2.5. `cultureRouter`
*   `listSportsFederations`: `publicProcedure.query()` → Returns active sports federations.
*   `listSportsEvents`: `publicProcedure.query()` → Returns upcoming sports events.
*   `listMediaOrganisations`: `publicProcedure.query()` → Returns licensed media organisations.

### 2.6. `educationExtendedRouter`
*   `listNationalExams`: `publicProcedure.query()` → Returns national examination schedules.
*   `myExamResults`: `protectedProcedure.query()` → Returns exam results linked to the current user.

## 3. Extended React Page Architecture

The following routes and page components must be added to `client/src/App.tsx` and implemented:

### 3.1. Social Protection & Inclusion
*   **Route:** `/social-protection`
*   **Component:** `SocialProtectionHub.tsx`
*   **Purpose:** Discovery of social protection programmes (cash transfers, grants) and disability registration information.

### 3.2. Environment & Climate
*   **Route:** `/environment`
*   **Component:** `EnvironmentHub.tsx`
*   **Purpose:** Public registry of EIA reports, water rights, and carbon projects.

### 3.3. Civic & Digital Identity
*   **Route:** `/my-credentials`
*   **Component:** `MyDigitalCredentials.tsx` (Protected)
*   **Purpose:** Wallet view of the user's verified digital credentials (national ID, passport, professional licences).

### 3.4. Consumer Protection
*   **Route:** `/consumer-protection`
*   **Component:** `ConsumerProtectionHub.tsx`
*   **Purpose:** Filing and tracking consumer complaints against businesses.

### 3.5. Sports & Culture
*   **Route:** `/culture`
*   **Component:** `CultureHub.tsx`
*   **Purpose:** Directory of sports federations, upcoming events, and licensed media organisations.

### 3.6. Diaspora Services
*   **Route:** `/diaspora`
*   **Component:** `DiasporaHub.tsx`
*   **Purpose:** Registration and services for Kenyan citizens living abroad.

## 4. Component Specifications

### `DigitalCredentialCard` (Dumb Component)
*   **Props:** `credentialType`, `issuingAuthority`, `issueDate`, `expiryDate`, `status`, `isVerified`
*   **Behavior:** Displays a digital credential with a verification badge. Uses conditional styling based on `status` (e.g., green for active, red for expired/revoked).

### `ProgrammeCard` (Dumb Component)
*   **Props:** `name`, `programmeType`, `targetBeneficiaries`, `benefitAmount`, `fundingSource`
*   **Behavior:** Displays a summary of a social protection programme with clear eligibility criteria.

### `EIAReportCard` (Dumb Component)
*   **Props:** `projectName`, `projectType`, `submissionDate`, `status`, `decision`
*   **Behavior:** Displays an EIA report summary, highlighting the current status (e.g., "Public Comment", "Approved").
