# Haki Navigator — Phases 5 to 9: Full Implementation Instructions

> **How to use this document:**
> Read this entire document before writing a single line of code. Implement one phase at a time in order (5 → 6 → 7 → 8 → 9). After each phase: run `pnpm check` (zero new TS errors), commit with the specified message, push to `feature/nav-search-ux-overhaul`, then immediately proceed to the next phase without stopping. After Phase 9 is pushed, do a full gap review against this document and the original spec (`pasted_content_15.txt`) and commit any fixes found.

---

## Universal Constraints (apply to every phase)

1. **Private by default** — user data is always scoped to the authenticated user. Never expose one user's data to another.
2. **No fabricated content** — never seed, hardcode, or generate fake notices, reviews, ratings, deadlines, costs, or partner names as real data.
3. **Disclaimers required** — any cost figure uses `KSh — to verify`; any timeline uses `Planning estimate: to verify`; any notice uses `Source: [URL] — not verified in real time`.
4. **Zero new TS errors** — run `pnpm check` before every commit. Only pre-existing errors in `KnowledgeBase.tsx` and `OfflinePacks.tsx` are acceptable.
5. **AppLayout on every page** — every new page must be wrapped in `<AppLayout>` from `client/src/components/AppLayout.tsx`.
6. **ContextualBackButton** — every detail/sub-page must include `<ContextualBackButton fallbackHref="..." />`.
7. **Mobile-first** — design for 360–390px viewport first. No horizontal scroll. All touch targets ≥ 44px.
8. **Drizzle migrations** — every new DB table must have a corresponding `.sql` migration file in `drizzle/` numbered sequentially (next is `0012_...`).
9. **tRPC only** — all client-server communication via typed tRPC procedures. No raw fetch calls.
10. **Commit message format** — `feat(<area>): Phase N — <Title>` e.g. `feat(notices): Phase 5 — Trusted Notice Board`.

---

## Phase 5 — Trusted Notice Board

### Goal
A manually-reviewed, source-linked public notice board. Home shows 3 newest notices with an unread badge. A full inbox allows filtering by institution, category, and date. Each notice has a structured detail page.

### DB Migration: `drizzle/0012_trusted_notice_board.sql`

Create the following tables:

```sql
notice_sources (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  shortName VARCHAR(64),
  authorityType ENUM('government','regulatory','judicial','county','other') NOT NULL DEFAULT 'government',
  websiteUrl VARCHAR(512),
  logoUrl VARCHAR(512),
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  verifiedAt TIMESTAMP,
  verifiedBy INT,         -- FK users.id
  notes TEXT,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
)

notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sourceId INT NOT NULL,  -- FK notice_sources.id
  title VARCHAR(512) NOT NULL,
  slug VARCHAR(512) NOT NULL UNIQUE,
  category ENUM('levy','regulation','gazette','tender','policy','court_order','county','other') NOT NULL DEFAULT 'other',
  headline TEXT NOT NULL,
  plainLanguageSummary TEXT,
  bodyHtml TEXT,
  originalUrl VARCHAR(512),
  publicationDate DATE,
  effectiveDate DATE,
  deadlineDate DATE,
  affectedGroups TEXT,
  whatChanged TEXT,
  previousPosition TEXT,
  whatToDoNext TEXT,
  verificationStatus ENUM('unverified','editor_reviewed','source_confirmed','superseded','retracted') NOT NULL DEFAULT 'unverified',
  reviewedBy INT,         -- FK users.id
  reviewedAt TIMESTAMP,
  supersededById INT,     -- FK notices.id (self-ref)
  isPublished BOOLEAN NOT NULL DEFAULT FALSE,
  publishedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
)

notice_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,  -- FK notices.id
  versionNumber INT NOT NULL DEFAULT 1,
  changeDescription TEXT,
  snapshotJson JSON,
  createdBy INT,          -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
)

notice_tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  tag VARCHAR(128) NOT NULL
)

notice_reads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  userId INT NOT NULL,
  readAt TIMESTAMP DEFAULT NOW(),
  UNIQUE KEY uq_notice_user (noticeId, userId)
)

notice_saves (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  userId INT NOT NULL,
  savedAt TIMESTAMP DEFAULT NOW(),
  UNIQUE KEY uq_notice_save (noticeId, userId)
)

notice_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  sourceId INT,           -- NULL = all sources
  category VARCHAR(64),   -- NULL = all categories
  createdAt TIMESTAMP DEFAULT NOW()
)

notice_review_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  reviewerId INT NOT NULL,
  action ENUM('submitted','approved','rejected','correction_requested','superseded','retracted') NOT NULL,
  notes TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
)
```

Also add these to `drizzle/schema.ts` with Drizzle ORM definitions and `export type` inferences.

### tRPC Router: `server/routers/notices.ts`

Create a `noticesRouter` with these procedures:

| Procedure | Type | Access | Description |
|-----------|------|--------|-------------|
| `getHomeNotices` | query | public | Returns 3 newest published notices. If authenticated, includes `isRead` and `isSaved` per notice. |
| `getUnreadCount` | query | protected | Returns count of published notices the user has not read. |
| `listNotices` | query | public | Paginated list with filters: `sourceId?`, `category?`, `search?`, `page`, `limit` (default 20). Returns notices with `isRead`/`isSaved` if authenticated. |
| `getNotice` | query | public | Returns full notice by `slug`. Marks as read if authenticated. |
| `markRead` | mutation | protected | Marks a notice as read (upsert into `notice_reads`). |
| `toggleSave` | mutation | protected | Toggles saved state in `notice_saves`. |
| `getSourceList` | query | public | Returns all verified `notice_sources` for filter dropdowns. |
| `adminCreateNotice` | mutation | adminProcedure | Creates a notice (draft). |
| `adminUpdateNotice` | mutation | adminProcedure | Updates a notice. Creates a `notice_versions` snapshot. |
| `adminPublishNotice` | mutation | adminProcedure | Sets `isPublished=true`, `publishedAt=now()`, records review event. |
| `adminRetractNotice` | mutation | adminProcedure | Sets `verificationStatus='retracted'`, records review event. |
| `adminListNotices` | query | adminProcedure | Returns all notices (draft + published) for admin management. |

Register in `server/routers.ts`: `notices: noticesRouter`.

### Seed Data

Seed 3 example notices in `server/seed.ts` (or a dedicated `server/seeds/notices.ts`) marked clearly as `isPublished: false` and `verificationStatus: 'unverified'` with a comment `// EXAMPLE LAYOUT DATA — not real policy`. Use generic titles like "Example Notice: Public Levy Update" with `originalUrl: 'https://example.com/placeholder'`. Never present them as real 2026 policy.

### Pages and Components

**`client/src/components/NoticeCard.tsx`** — compact notice card showing:
- Institution name + colour-coded left border (by `authorityType`)
- Verification status badge (amber `Unverified` / green `Editor reviewed` / blue `Source confirmed`)
- Category pill
- Publication date
- Headline (bold, 2-line clamp)
- Plain-language summary (1-line clamp)
- Unread red dot indicator (disappears after `markRead`)
- Save/bookmark toggle button
- "View" button → navigates to `/notices/[slug]`

**`client/src/components/HomeNoticePanel.tsx`** — Home page module:
- Section heading "TRUSTED NOTICE BOARD" with eyebrow "CURATED & SOURCE-LINKED"
- Unread count badge (red, caps at `99+`) on the bell icon
- 3 `<NoticeCard />` items from `getHomeNotices`
- "View all notices →" link to `/notices`
- If 0 notices: empty state "No notices published yet"

**`client/src/pages/NoticeInbox.tsx`** — route `/notices`:
- Sticky top bar: bell icon + unread count, "Mark all read" button, "Newest" sort toggle
- Filter row: All / by institution (icon chips) / by category (pill tabs) / date range
- Scrollable list of `<NoticeCard />` items
- Pagination or infinite scroll
- Each card has colour-coded institution border

**`client/src/pages/NoticeDetail.tsx`** — route `/notices/:slug`:
- `<ContextualBackButton fallbackHref="/notices" />`
- 7 structured panels in order:
  1. **Reliability & Source** — authority name, source URL (external link), publication date, ingestion date, verification status badge, reviewer name (if reviewed), supersession status
  2. **What Changed** — `whatChanged` field, explicitly attributed: `"As stated by [source]"`
  3. **Effective Date & Deadlines** — effective date, deadline (or `Not stated by source`), timezone note
  4. **Who May Be Affected** — `affectedGroups` with uncertainty label
  5. **Previous Position** — `previousPosition` with source link (or `No prior position recorded`)
  6. **What To Do Next** — `whatToDoNext`, official contact/channel, link to `originalUrl`
  7. **Plain Language Summary** — `plainLanguageSummary`, accessibility-friendly layout
- Save button (toggle)
- Share button (copies URL)
- "Report an issue with this notice" link (mailto or modal — placeholder is fine)

**`client/src/pages/AdminNotices.tsx`** — route `/admin/notices`:
- Table of all notices (draft + published) with status, source, category, publication date
- "Create notice" button → inline form or modal
- "Edit" / "Publish" / "Retract" actions per row
- Uses `adminProcedure` — gate with admin role check

### Wire into App.tsx and Home.tsx

- Add routes: `/notices`, `/notices/:slug`, `/admin/notices`
- Insert `<HomeNoticePanel />` into `Home.tsx` below the BUILDING HAKI NAVIGATOR panel and above the domain grid

### Commit message
```
feat(notices): Phase 5 — Trusted Notice Board
```

---

## Phase 6 — Community Pulse (Informal Participation)

### Goal
An informal, non-official community feedback feature. Clearly labelled as NOT an official government consultation. Founders and citizens can create a Community Pulse to gather informal feedback on a topic.

### DB Migration: `drizzle/0013_community_pulse.sql`

```sql
consultations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  creatorId INT NOT NULL,           -- FK users.id
  title VARCHAR(512) NOT NULL,
  slug VARCHAR(512) NOT NULL UNIQUE,
  description TEXT,
  mode ENUM('community_pulse','official_consultation') NOT NULL DEFAULT 'community_pulse',
  status ENUM('draft','open','closed','archived') NOT NULL DEFAULT 'draft',
  collectionWindowStart TIMESTAMP,
  collectionWindowEnd TIMESTAMP,
  minimumAggregationThreshold INT NOT NULL DEFAULT 10,  -- min responses before showing results
  isAnonymousAllowed BOOLEAN NOT NULL DEFAULT TRUE,
  privacyNoticeText TEXT,
  methodologyNotes TEXT,
  verifiedIssuerId INT,             -- FK users.id — only for official_consultation mode
  verifiedIssuerName VARCHAR(255),
  mandateSource VARCHAR(512),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
)

consultation_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  questionNumber INT NOT NULL,
  questionText TEXT NOT NULL,
  questionType ENUM('text','single_choice','multiple_choice','rating_1_5','yes_no') NOT NULL DEFAULT 'text',
  optionsJson JSON,                 -- for choice types
  isRequired BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW()
)

participation_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  respondentId INT,                 -- NULL if anonymous
  sessionToken VARCHAR(128),        -- for rate-limiting anonymous responses
  isAnonymous BOOLEAN NOT NULL DEFAULT FALSE,
  submittedAt TIMESTAMP DEFAULT NOW(),
  ipHash VARCHAR(64),               -- hashed, for dedup only
  consentGiven BOOLEAN NOT NULL DEFAULT FALSE
)

response_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  responseId INT NOT NULL,          -- FK participation_responses.id
  questionId INT NOT NULL,
  answerText TEXT,
  answerChoicesJson JSON
)

response_receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  responseId INT NOT NULL UNIQUE,
  receiptCode VARCHAR(64) NOT NULL UNIQUE,
  issuedAt TIMESTAMP DEFAULT NOW()
)

moderation_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  reportedBy INT,                   -- FK users.id
  reportType ENUM('spam','abusive','misinformation','other') NOT NULL DEFAULT 'other',
  description TEXT,
  status ENUM('open','reviewed','dismissed','actioned') NOT NULL DEFAULT 'open',
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
)

aggregate_publications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  publishedAt TIMESTAMP DEFAULT NOW(),
  aggregateJson JSON NOT NULL,      -- pre-computed, privacy-safe aggregate
  responseCount INT NOT NULL,
  methodologyNotes TEXT,
  publishedBy INT                   -- FK users.id
)
```

Add all to `drizzle/schema.ts`.

### tRPC Router: `server/routers/participation.ts`

| Procedure | Type | Access | Description |
|-----------|------|--------|-------------|
| `listOpenPulses` | query | public | Returns open `community_pulse` consultations with response count (if above threshold) |
| `getPulse` | query | public | Returns full consultation + questions by slug |
| `submitResponse` | mutation | public | Validates consent, rate-limits by `ipHash`, inserts response + answers + receipt. Returns `receiptCode`. |
| `getMyReceipt` | query | protected | Returns receipt for a response the user submitted |
| `createPulse` | mutation | protected | Creates a `community_pulse` consultation (draft) |
| `updatePulse` | mutation | protected | Updates own consultation (only if draft) |
| `openPulse` | mutation | protected | Sets status to `open`, validates window dates |
| `closePulse` | mutation | protected | Sets status to `closed` |
| `getAggregateResults` | query | public | Returns published aggregate for a consultation (only if above threshold and published) |
| `adminPublishAggregate` | mutation | adminProcedure | Computes and publishes aggregate |
| `adminModerationQueue` | query | adminProcedure | Returns open moderation reports |
| `reportContent` | mutation | protected | Submits a moderation report |

Register in `server/routers.ts`: `participation: participationRouter`.

### Pages and Components

**`client/src/components/PulseCard.tsx`** — compact card for a Community Pulse:
- Title, creator name, open/closed status chip
- Collection window (open until date)
- Response count (only shown if above `minimumAggregationThreshold`)
- Disclaimer label: `Community feedback only — not an official consultation`
- "Participate" button → `/pulse/[slug]`

**`client/src/pages/PulseInbox.tsx`** — route `/pulse`:
- Heading "COMMUNITY PULSE" with eyebrow "INFORMAL FEEDBACK — NOT OFFICIAL CONSULTATION"
- List of open pulses using `<PulseCard />`
- "Create a pulse" button (authenticated users only)
- Empty state

**`client/src/pages/PulseDetail.tsx`** — route `/pulse/:slug`:
- `<ContextualBackButton fallbackHref="/pulse" />`
- Prominent disclaimer banner: `This is informal community feedback. It is not an official government consultation, representative poll, or citizen mandate.`
- Consultation title, description, collection window
- Question list with answer inputs (text / choice / rating / yes-no)
- Consent checkbox (required): `I understand this is informal feedback and my response may be aggregated and published in anonymised form.`
- Anonymous toggle (if `isAnonymousAllowed`)
- Submit → shows receipt code
- Results section (below form, only if aggregate is published and above threshold): bar charts / counts with methodology note

**`client/src/pages/CreatePulse.tsx`** — route `/pulse/create`:
- Form: title, description, collection window, question builder (add/remove/reorder questions), anonymous allowed toggle, privacy notice text
- Preview mode
- Save as draft / Open for responses buttons

### Wire into App.tsx and Home.tsx

- Add routes: `/pulse`, `/pulse/create`, `/pulse/:slug`
- Add a small "Community Pulse" entry to the Home page (below the notice board panel) — just a heading, 2 open pulse cards, and a "View all →" link. If no open pulses: show "No active pulses" empty state.

### Commit message
```
feat(participation): Phase 6 — Community Pulse
```

---

## Phase 7 — Institutional Service Intelligence (Private Dashboard)

### Goal
A private dashboard for verified participating institutions to track their own service delivery data. No public scores or rankings. All metrics labelled with source, methodology, and data-quality state.

### DB Migration: `drizzle/0014_institutional_intelligence.sql`

```sql
institutions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  shortName VARCHAR(64),
  institutionType ENUM('national_government','county_government','regulatory','parastatal','ngo','private','other') NOT NULL DEFAULT 'national_government',
  websiteUrl VARCHAR(512),
  logoUrl VARCHAR(512),
  adminUserId INT,                  -- FK users.id — institution admin
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  verifiedAt TIMESTAMP,
  verifiedBy INT,
  createdAt TIMESTAMP DEFAULT NOW()
)

service_catalogue (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  serviceName VARCHAR(255) NOT NULL,
  serviceDescription TEXT,
  serviceCategory VARCHAR(128),
  statedDeliveryTimeLabel VARCHAR(128),  -- e.g. "3–5 working days (stated)"
  operatingHours VARCHAR(255),
  serviceChannel ENUM('in_person','online','phone','hybrid','other') NOT NULL DEFAULT 'in_person',
  officialSourceUrl VARCHAR(512),
  lastVerifiedAt TIMESTAMP,
  isActive BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
)

service_metric_definitions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  metricName VARCHAR(255) NOT NULL,
  metricDescription TEXT,
  unit VARCHAR(64),                 -- e.g. "minutes", "days", "count"
  collectionMethod ENUM('self_reported','citizen_reported','operational_data','survey','other') NOT NULL DEFAULT 'self_reported',
  methodology TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
)

metric_observations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  metricDefinitionId INT NOT NULL,
  observedValue DECIMAL(12,4) NOT NULL,
  observationDate DATE NOT NULL,
  collectionPeriodStart DATE,
  collectionPeriodEnd DATE,
  sampleSize INT,
  dataQualityState ENUM('raw','reviewed','verified','disputed') NOT NULL DEFAULT 'raw',
  sourceNote TEXT,
  recordedBy INT,                   -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
)

institution_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  relatedEntityType ENUM('metric_observation','moderation_report','notice','other') NOT NULL DEFAULT 'other',
  relatedEntityId INT,
  responseText TEXT NOT NULL,
  respondedBy INT,                  -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
)

correction_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  relatedEntityType VARCHAR(64),
  relatedEntityId INT,
  requestDescription TEXT NOT NULL,
  status ENUM('open','under_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  requestedBy INT,
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
)
```

Add all to `drizzle/schema.ts`.

### tRPC Router: `server/routers/institutions.ts`

| Procedure | Type | Access | Description |
|-----------|------|--------|-------------|
| `getMyInstitution` | query | protected | Returns the institution where `adminUserId = ctx.user.id` |
| `updateServiceCatalogue` | mutation | protected | Adds/updates a service in `service_catalogue` (own institution only) |
| `addMetricDefinition` | mutation | protected | Creates a metric definition (own institution only) |
| `recordObservation` | mutation | protected | Inserts a `metric_observations` record (own institution only) |
| `getDashboard` | query | protected | Returns institution profile + service catalogue + recent metric observations (own institution only) |
| `submitCorrectionRequest` | mutation | protected | Submits a correction request |
| `adminListInstitutions` | query | adminProcedure | Lists all institutions |
| `adminVerifyInstitution` | mutation | adminProcedure | Sets `isVerified=true` |
| `adminAssignAdmin` | mutation | adminProcedure | Sets `adminUserId` for an institution |

Register in `server/routers.ts`: `institutions: institutionsRouter`.

### Pages and Components

**`client/src/pages/InstitutionDashboard.tsx`** — route `/institution/dashboard`:
- Gate: must be authenticated AND `getMyInstitution` returns a record; otherwise show "You are not registered as an institution administrator" with a contact prompt
- Institution profile header (name, type, verified badge, website)
- Service catalogue table: service name, category, stated delivery time, channel, last verified date, edit button
- Metrics section: list of metric definitions with "Add observation" button per metric
- Recent observations table: value, date, sample size, data quality state
- All metrics labelled: `Source: [collectionMethod] — Methodology: [methodology]`
- Disclaimer: `This dashboard is for internal operational use only. No data is publicly visible without a separate publication approval.`

**`client/src/pages/AdminInstitutions.tsx`** — route `/admin/institutions`:
- Table of all institutions with verified status, admin user, service count
- "Verify" button, "Assign admin" button
- Uses `adminProcedure`

### Wire into App.tsx

- Add routes: `/institution/dashboard`, `/admin/institutions`
- Do NOT add to Home page yet — this is a private internal tool

### Commit message
```
feat(institutions): Phase 7 — Institutional Service Intelligence
```

---

## Phase 8 — Verified Business Directory

### Goal
A searchable directory of businesses with verified/claimed profiles. No public ratings or reviews yet. Businesses can claim their profile. Customers can submit private feedback to the business only.

### DB Migration: `drizzle/0015_business_directory.sql`

```sql
business_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  legalName VARCHAR(255) NOT NULL,
  tradingName VARCHAR(255),
  slug VARCHAR(512) NOT NULL UNIQUE,
  claimStatus ENUM('unclaimed','claim_pending','claimed','verified') NOT NULL DEFAULT 'unclaimed',
  claimedByUserId INT,              -- FK users.id
  claimedAt TIMESTAMP,
  verifiedAt TIMESTAMP,
  verifiedBy INT,
  businessType VARCHAR(128),
  serviceCategories JSON,           -- array of strings
  serviceArea VARCHAR(255),
  operatingHours VARCHAR(255),
  publicContactChannel VARCHAR(255),
  officialWebsite VARCHAR(512),
  accessibilityInfo TEXT,
  lastVerificationDate DATE,
  isActive BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
)

business_claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  claimantUserId INT NOT NULL,
  evidenceDescription TEXT,
  evidenceUrl VARCHAR(512),
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
)

business_service_offerings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  offeringName VARCHAR(255) NOT NULL,
  description TEXT,
  priceRangeLabel VARCHAR(128),     -- e.g. "KSh 500–2,000 (estimate)"
  isActive BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW()
)

business_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  submittedByUserId INT,
  experienceType ENUM('positive','neutral','negative','question') NOT NULL DEFAULT 'neutral',
  feedbackText TEXT NOT NULL,
  isPrivateToBusinessOnly BOOLEAN NOT NULL DEFAULT TRUE,
  isAnonymous BOOLEAN NOT NULL DEFAULT FALSE,
  moderationStatus ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  submittedAt TIMESTAMP DEFAULT NOW()
)

business_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  feedbackId INT NOT NULL,
  respondedByUserId INT NOT NULL,
  responseText TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT NOW()
)

business_moderation_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT,
  feedbackId INT,
  moderatorId INT NOT NULL,
  action ENUM('approved','rejected','flagged','removed') NOT NULL,
  reason TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
)
```

Add all to `drizzle/schema.ts`.

### tRPC Router: `server/routers/businesses.ts`

| Procedure | Type | Access | Description |
|-----------|------|--------|-------------|
| `searchBusinesses` | query | public | Paginated search by name/category/area. Returns profile summary (no feedback). |
| `getBusinessProfile` | query | public | Returns full profile + service offerings. No feedback shown publicly. |
| `submitClaimRequest` | mutation | protected | Submits a `business_claims` record with evidence |
| `submitFeedback` | mutation | protected | Submits private feedback (always `isPrivateToBusinessOnly: true` initially) |
| `getMyBusinessDashboard` | query | protected | Returns own claimed business profile + private feedback (claimed user only) |
| `respondToFeedback` | mutation | protected | Business owner responds to feedback (own business only) |
| `adminListBusinesses` | query | adminProcedure | Lists all businesses with claim status |
| `adminApproveClaim` | mutation | adminProcedure | Approves a claim, sets `claimStatus='claimed'`, `claimedByUserId` |
| `adminVerifyBusiness` | mutation | adminProcedure | Sets `claimStatus='verified'` |
| `adminModerateFeedback` | mutation | adminProcedure | Approves/rejects feedback |

Register in `server/routers.ts`: `businesses: businessesRouter`.

### Pages and Components

**`client/src/pages/BusinessDirectory.tsx`** — route `/directory`:
- Search bar (name, category, area)
- Filter chips: category, service area
- Grid of business profile cards (name, trading name, claim status badge, service categories, area)
- "Claim this business" button on unclaimed profiles (authenticated only)
- Empty state

**`client/src/pages/BusinessProfile.tsx`** — route `/directory/:slug`:
- `<ContextualBackButton fallbackHref="/directory" />`
- Business name, trading name, verified/claimed badge
- Service categories, area, operating hours, contact, website, accessibility info
- Service offerings list
- "Submit feedback" button (authenticated) → inline form
- Disclaimer: `Feedback is private to the business by default. No public ratings or reviews are shown.`
- No star ratings, no public review aggregates

**`client/src/pages/BusinessDashboard.tsx`** — route `/business/dashboard`:
- Gate: must be authenticated AND own a claimed business
- Profile editor (update operating hours, contact, offerings)
- Private feedback inbox (list of submitted feedback)
- Respond to feedback button
- Disclaimer: `Feedback is for your internal improvement only. No public scores are generated.`

**`client/src/pages/AdminBusinesses.tsx`** — route `/admin/businesses`:
- Table of all businesses + claim status
- Approve/reject claim requests
- Moderation queue for feedback

### Wire into App.tsx and Home.tsx

- Add routes: `/directory`, `/directory/:slug`, `/business/dashboard`, `/admin/businesses`
- Add a "Business Directory" entry to the Home page domain grid (one tile)

### Commit message
```
feat(businesses): Phase 8 — Verified Business Directory
```

---

## Phase 9 — Official Consultation Workspace

### Goal
Extend the participation module (Phase 6) to support verified-issuer official consultations. Strictly separated from Community Pulse. Requires a verified issuer identity and governance plan before a consultation can be created.

### DB Changes (extend existing tables, new migration: `drizzle/0016_official_consultation.sql`)

```sql
-- Extend consultations table with official consultation fields
-- (Add columns via ALTER TABLE or add to schema.ts and create new migration)
ALTER TABLE consultations ADD COLUMN officialMandateUrl VARCHAR(512);
ALTER TABLE consultations ADD COLUMN officialDeadlineTimezone VARCHAR(64);
ALTER TABLE consultations ADD COLUMN accessibilityPlan TEXT;
ALTER TABLE consultations ADD COLUMN offlineEntryAllowed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE consultations ADD COLUMN governanceApprovalRef VARCHAR(255);
ALTER TABLE consultations ADD COLUMN dataGovernanceApprovedAt TIMESTAMP;
ALTER TABLE consultations ADD COLUMN dataGovernanceApprovedBy INT;

-- Official consultation audit
CREATE TABLE consultation_audit_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  actorId INT NOT NULL,
  eventType VARCHAR(128) NOT NULL,
  metadata JSON,
  createdAt TIMESTAMP DEFAULT NOW()
);

-- Offline/assisted entry records
CREATE TABLE offline_response_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  enteredByUserId INT NOT NULL,   -- the assistant/staff who entered it
  respondentReference VARCHAR(128), -- anonymised reference only
  provenanceNote TEXT,
  submittedAt TIMESTAMP DEFAULT NOW()
);
```

Add to `drizzle/schema.ts`.

### tRPC Router additions: `server/routers/participation.ts`

Add to the existing `participationRouter`:

| Procedure | Type | Access | Description |
|-----------|------|--------|-------------|
| `adminCreateOfficialConsultation` | mutation | adminProcedure | Creates an `official_consultation` mode consultation. Requires `verifiedIssuerId`, `mandateSource`, `governanceApprovalRef`. |
| `adminOpenOfficialConsultation` | mutation | adminProcedure | Opens official consultation. Validates all required fields. Records audit event. |
| `adminCloseOfficialConsultation` | mutation | adminProcedure | Closes official consultation. Records audit event. |
| `submitOfficialResponse` | mutation | protected | Submits a response to an official consultation. Requires explicit consent. Issues receipt. |
| `getOfficialConsultationDetail` | query | public | Returns official consultation + questions. Shows verified issuer badge, mandate source, governance approval status. |
| `adminRecordOfflineEntry` | mutation | adminProcedure | Records an offline/assisted entry with provenance note. |
| `adminGetConsultationAudit` | query | adminProcedure | Returns audit trail for a consultation. |

### Pages and Components

**`client/src/pages/OfficialConsultationDetail.tsx`** — route `/consultation/:slug`:
- `<ContextualBackButton fallbackHref="/pulse" />`
- Prominent verified issuer banner: institution name, mandate source link, governance approval reference
- Disclaimer: `This is an official consultation issued by [institution]. Responses are subject to the stated methodology, privacy notice, and data governance plan.`
- Collection window with timezone
- Accessibility plan note
- Question list with answer inputs
- Consent flow (required checkbox + privacy notice text)
- Anonymous option (only if allowed and risk-reviewed)
- Submit → receipt code shown + downloadable receipt
- Results: only shown after official publication of aggregate

**`client/src/pages/AdminOfficialConsultations.tsx`** — route `/admin/consultations`:
- Separate tab/section from Community Pulse admin
- Create official consultation form (all required governance fields)
- Open/close controls
- Offline entry recorder
- Audit trail viewer
- Aggregate publication control

### Update Home.tsx

- The Community Pulse section added in Phase 6 should now show a separate "Official Consultations" subsection below it, listing any open official consultations with a verified issuer badge.

### Wire into App.tsx

- Add routes: `/consultation/:slug`, `/admin/consultations`

### Final Gap Review (after Phase 9 is committed and pushed)

After pushing Phase 9, do a full review against `pasted_content_15.txt` and this document. Check:

1. All 5 product areas (A–E) have pages, routes, and DB tables
2. All acceptance criteria in section J of the spec are met
3. All pages use `<AppLayout>` and `<ContextualBackButton>` where appropriate
4. No fabricated data is seeded as real
5. All disclaimers are present on notice, participation, institution, and business pages
6. `pnpm check` passes with zero new errors
7. All new routes are registered in `App.tsx`
8. All new routers are registered in `server/routers.ts`
9. All new DB tables have both a `.sql` migration file and a `drizzle/schema.ts` definition

Commit any fixes found with message:
```
fix(all): Phase 9 gap review — missing items from spec
```

---

## Summary Table

| Phase | Area | Key deliverables | Commit message |
|-------|------|-----------------|----------------|
| 5 | Trusted Notice Board | `notice_sources`, `notices`, 8 tRPC procedures, NoticeCard, HomeNoticePanel, NoticeInbox, NoticeDetail, AdminNotices | `feat(notices): Phase 5 — Trusted Notice Board` |
| 6 | Community Pulse | `consultations`, `participation_responses`, 11 tRPC procedures, PulseCard, PulseInbox, PulseDetail, CreatePulse | `feat(participation): Phase 6 — Community Pulse` |
| 7 | Institutional Intelligence | `institutions`, `service_catalogue`, `metric_observations`, 9 tRPC procedures, InstitutionDashboard, AdminInstitutions | `feat(institutions): Phase 7 — Institutional Service Intelligence` |
| 8 | Business Directory | `business_profiles`, `business_feedback`, 10 tRPC procedures, BusinessDirectory, BusinessProfile, BusinessDashboard, AdminBusinesses | `feat(businesses): Phase 8 — Verified Business Directory` |
| 9 | Official Consultation | Extend participation tables, 7 new tRPC procedures, OfficialConsultationDetail, AdminOfficialConsultations, gap review | `feat(participation): Phase 9 — Official Consultation Workspace` |
