CREATE TABLE "analytics_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"sessionId" varchar(128),
	"eventType" varchar(64) NOT NULL,
	"entityType" varchar(64),
	"entityId" integer,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer DEFAULT 1 NOT NULL,
	"businessName" varchar(255) NOT NULL,
	"businessLogoUrl" varchar(512),
	"isVerified" boolean DEFAULT true NOT NULL,
	"title" varchar(255) NOT NULL,
	"category" varchar(64) DEFAULT 'Announcements' NOT NULL,
	"summary" text NOT NULL,
	"content" text NOT NULL,
	"imageUrl" varchar(512),
	"attachments" json,
	"websiteUrl" varchar(512),
	"contactEmail" varchar(320),
	"contactPhone" varchar(64),
	"deliveryCount" integer DEFAULT 0 NOT NULL,
	"viewsCount" integer DEFAULT 0 NOT NULL,
	"uniqueViewersCount" integer DEFAULT 0 NOT NULL,
	"readCompletionCount" integer DEFAULT 0 NOT NULL,
	"clickThroughCount" integer DEFAULT 0 NOT NULL,
	"totalTimeSpentSeconds" integer DEFAULT 0 NOT NULL,
	"returningViewsCount" integer DEFAULT 0 NOT NULL,
	"publishedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_inquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer NOT NULL,
	"senderName" varchar(255) NOT NULL,
	"senderEmail" varchar(320) NOT NULL,
	"senderPhone" varchar(64),
	"subject" varchar(255),
	"message" text NOT NULL,
	"status" text DEFAULT 'unread' NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "cipe_analytics_daily" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"date" varchar(32) NOT NULL,
	"viewsCount" integer DEFAULT 0 NOT NULL,
	"readingCompletionCount" integer DEFAULT 0 NOT NULL,
	"askHakiQuestionsCount" integer DEFAULT 0 NOT NULL,
	"responsesCount" integer DEFAULT 0 NOT NULL,
	"memorandaCount" integer DEFAULT 0 NOT NULL,
	"countyDistributionJson" json,
	"topConcernThemesJson" json,
	"topSupportThemesJson" json
);
--> statement-breakpoint
CREATE TABLE "cipe_discussions" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"userId" integer,
	"authorName" varchar(255) NOT NULL,
	"authorRole" varchar(64) DEFAULT 'citizen' NOT NULL,
	"questionOrComment" text NOT NULL,
	"category" varchar(64) DEFAULT 'clarification' NOT NULL,
	"officialResponse" text,
	"respondedAt" timestamp,
	"respondedBy" varchar(255),
	"upvotes" integer DEFAULT 0 NOT NULL,
	"isPinned" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "cipe_identity_verifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"sessionToken" varchar(128),
	"nationalIdHash" varchar(128) NOT NULL,
	"maskedNationalId" varchar(32) NOT NULL,
	"phoneHash" varchar(128) NOT NULL,
	"maskedPhone" varchar(32) NOT NULL,
	"otpCode" varchar(12) NOT NULL,
	"otpExpiresAt" timestamp NOT NULL,
	"status" varchar(32) DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"verificationToken" varchar(128),
	"verifiedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cipe_identity_verifications_verificationToken_unique" UNIQUE("verificationToken")
);
--> statement-breakpoint
CREATE TABLE "cipe_memoranda" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"submitterName" varchar(255) NOT NULL,
	"organizationName" varchar(255),
	"submitterType" varchar(64) DEFAULT 'individual' NOT NULL,
	"title" varchar(512) NOT NULL,
	"executiveSummary" text NOT NULL,
	"fullText" text,
	"documentUrl" varchar(512),
	"keyRecommendations" json,
	"status" varchar(64) DEFAULT 'submitted' NOT NULL,
	"submittedAt" timestamp DEFAULT now(),
	"verificationId" integer,
	"identityHash" varchar(128),
	"isIdentityVerified" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "civic_poll_aggregates" (
	"id" serial PRIMARY KEY NOT NULL,
	"pollId" integer NOT NULL,
	"totalResponses" integer DEFAULT 0 NOT NULL,
	"distributionJson" json NOT NULL,
	"topDriversJson" json NOT NULL,
	"regionalBreakdownJson" json NOT NULL,
	"aiThemesJson" json,
	"minimumAggregationThreshold" integer DEFAULT 10 NOT NULL,
	"methodologyNotes" text,
	"isPublished" boolean DEFAULT false NOT NULL,
	"publishedAt" timestamp,
	"publishedBy" integer,
	"generatedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "civic_poll_notification_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"pollId" integer NOT NULL,
	"userId" integer,
	"sessionToken" varchar(128),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "civic_poll_receipts" (
	"id" serial PRIMARY KEY NOT NULL,
	"responseId" integer NOT NULL,
	"receiptCode" varchar(64) NOT NULL,
	"issuedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "civic_poll_receipts_responseId_unique" UNIQUE("responseId"),
	CONSTRAINT "civic_poll_receipts_receiptCode_unique" UNIQUE("receiptCode")
);
--> statement-breakpoint
CREATE TABLE "civic_poll_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"pollId" integer NOT NULL,
	"respondentId" integer,
	"sessionToken" varchar(128),
	"voteId" varchar(128) NOT NULL,
	"selectedReasonsJson" json,
	"comment" text,
	"county" varchar(128),
	"enableNotifications" boolean DEFAULT false NOT NULL,
	"consentGiven" boolean DEFAULT false NOT NULL,
	"isAnonymous" boolean DEFAULT true NOT NULL,
	"verificationId" integer,
	"identityHash" varchar(128),
	"ipHash" varchar(64),
	"submittedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "civic_polls" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(512) NOT NULL,
	"title" varchar(512) NOT NULL,
	"organizationName" varchar(255) NOT NULL,
	"organizationType" varchar(64) DEFAULT 'other' NOT NULL,
	"isIssuerVerified" boolean DEFAULT false NOT NULL,
	"logoUrl" varchar(512),
	"whyItMatters" text NOT NULL,
	"essentialBackground" text NOT NULL,
	"policyComparison" json,
	"estimatedTimeSeconds" integer DEFAULT 30 NOT NULL,
	"closingDate" timestamp,
	"timezone" varchar(64) DEFAULT 'Africa/Nairobi' NOT NULL,
	"totalResponses" integer DEFAULT 0 NOT NULL,
	"category" varchar(128) NOT NULL,
	"jurisdiction" varchar(64) DEFAULT 'national' NOT NULL,
	"county" varchar(128),
	"pollType" varchar(64) DEFAULT 'single_choice' NOT NULL,
	"question" text NOT NULL,
	"optionsJson" json,
	"scenariosJson" json,
	"budgetCategoriesJson" json,
	"influenceReasonsJson" json,
	"relatedConsultationSlug" varchar(512),
	"relatedJourneySlug" varchar(512),
	"relatedLawUrl" varchar(512),
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"isDemo" boolean DEFAULT false NOT NULL,
	"sourceUrl" varchar(512),
	"verificationStatus" varchar(32) DEFAULT 'unverified' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "civic_polls_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_entity_performance_rankings" (
	"id" serial PRIMARY KEY NOT NULL,
	"organisationId" integer,
	"category" varchar(100) NOT NULL,
	"avgProcessingTimeHours" numeric(8, 2),
	"satisfactionRate" numeric(5, 2),
	"specializations" json,
	"speedRank" integer,
	"trustRank" integer,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_synchronization_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"serviceName" varchar(128) DEFAULT 'passport-ke' NOT NULL,
	"sourceUrl" text NOT NULL,
	"sourceName" text NOT NULL,
	"previousFeesJson" json NOT NULL,
	"updatedFeesJson" json NOT NULL,
	"status" varchar(32) DEFAULT 'verified' NOT NULL,
	"conflictNotes" text,
	"syncedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "knowledge_governance_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"articleSlug" varchar(128) NOT NULL,
	"sourceAuthority" text NOT NULL,
	"effectiveDate" varchar(64) NOT NULL,
	"supersededVersion" varchar(64),
	"reviewSchedule" text,
	"applicableCounties" json,
	"relatedLaws" json,
	"relatedServices" json,
	"relatedJourneys" json,
	"reviewStatus" varchar(64) DEFAULT 'APPROVED' NOT NULL,
	"loggedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "national_relationship_graph" (
	"id" serial PRIMARY KEY NOT NULL,
	"citizenId" varchar(64),
	"intentSlug" varchar(128) NOT NULL,
	"lifeEventSlug" varchar(128),
	"serviceSlug" varchar(128) NOT NULL,
	"journeySlug" varchar(128) NOT NULL,
	"institutionKey" varchar(128) NOT NULL,
	"officeKey" varchar(128),
	"documentSlug" varchar(128),
	"lawSlug" varchar(128),
	"notificationTemplate" text,
	"analyticsEvent" varchar(128),
	"offlineBundleKey" varchar(128),
	"aiGuidancePrompt" text,
	"graphVersion" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "official_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"uuid" varchar(64) NOT NULL,
	"title" text NOT NULL,
	"category" varchar(64) NOT NULL,
	"issuingAuthority" text NOT NULL,
	"validityPeriod" text,
	"renewalRules" text,
	"replacementRules" text,
	"legalAuthority" text,
	"dependencies" json,
	"lifecycle" text DEFAULT 'active' NOT NULL,
	"fees" json,
	"processingTime" text,
	"version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"provenance" text,
	"lastVerifiedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "official_documents_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "organization_announcement_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"announcementId" integer NOT NULL,
	"businessProfileId" integer,
	"eventType" varchar(32) NOT NULL,
	"durationSeconds" integer,
	"userId" integer,
	"sessionToken" varchar(128),
	"occurredAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "phase5_analytics_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"tenantId" varchar(64) DEFAULT 'default' NOT NULL,
	"organizationId" integer,
	"userId" integer,
	"sessionId" varchar(128),
	"eventType" varchar(64) NOT NULL,
	"entityType" varchar(64),
	"entityId" integer,
	"channel" varchar(64) DEFAULT 'web' NOT NULL,
	"metadata" json,
	"provenance" varchar(128) DEFAULT 'official_organization_information' NOT NULL,
	"confidenceScore" integer DEFAULT 100 NOT NULL,
	"consentGiven" boolean DEFAULT true NOT NULL,
	"idempotencyKey" varchar(128),
	"occurredAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "phase5_analytics_events_idempotencyKey_unique" UNIQUE("idempotencyKey")
);
--> statement-breakpoint
CREATE TABLE "phase5_provenance_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"targetEntity" varchar(64) NOT NULL,
	"targetEntityId" integer NOT NULL,
	"evidenceClass" varchar(128) NOT NULL,
	"sourceUrl" varchar(512),
	"verifiedBy" varchar(255),
	"verificationMethod" varchar(128) DEFAULT 'direct_registry_sync' NOT NULL,
	"confidenceScore" integer DEFAULT 100 NOT NULL,
	"isFresh" boolean DEFAULT true NOT NULL,
	"verifiedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "phase5_semantic_metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"metricId" varchar(128) NOT NULL,
	"name" varchar(255) NOT NULL,
	"businessQuestion" text NOT NULL,
	"definition" text NOT NULL,
	"formula" text NOT NULL,
	"entityGrain" varchar(64) NOT NULL,
	"dimensions" json NOT NULL,
	"timeWindow" varchar(32) DEFAULT '30d' NOT NULL,
	"currentValue" text NOT NULL,
	"trendPercentage" varchar(32),
	"provenance" varchar(128) DEFAULT 'haki_generated_aggregated_intelligence' NOT NULL,
	"confidenceScore" integer DEFAULT 95 NOT NULL,
	"sampleSize" integer DEFAULT 0 NOT NULL,
	"minimumAggregationThreshold" integer DEFAULT 10 NOT NULL,
	"dataStatus" varchar(32) DEFAULT 'measured' NOT NULL,
	"caveats" text,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "phase5_semantic_metrics_metricId_unique" UNIQUE("metricId")
);
--> statement-breakpoint
CREATE TABLE "platform_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer DEFAULT 0 NOT NULL,
	"category" varchar(32) DEFAULT 'general' NOT NULL,
	"notificationType" varchar(64) DEFAULT 'alert' NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"isRead" boolean DEFAULT false NOT NULL,
	"isArchived" boolean DEFAULT false NOT NULL,
	"entityType" varchar(64),
	"entityId" varchar(128),
	"actionUrl" varchar(512),
	"priority" varchar(32) DEFAULT 'normal' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"reportType" varchar(64) NOT NULL,
	"periodStart" date NOT NULL,
	"periodEnd" date NOT NULL,
	"data" json NOT NULL,
	"generatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_quality_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"entityType" varchar(64) NOT NULL,
	"entitySlug" varchar(128) NOT NULL,
	"completenessScore" real DEFAULT 1 NOT NULL,
	"provenanceScore" real DEFAULT 1 NOT NULL,
	"verificationScore" real DEFAULT 1 NOT NULL,
	"reviewCurrencyScore" real DEFAULT 1 NOT NULL,
	"relationshipIntegrityScore" real DEFAULT 1 NOT NULL,
	"searchabilityScore" real DEFAULT 1 NOT NULL,
	"offlineReadinessScore" real DEFAULT 1 NOT NULL,
	"overallQualityScore" real DEFAULT 1 NOT NULL,
	"assessmentDetails" json,
	"assessedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notice_reads" DROP CONSTRAINT "uq_notice_user";--> statement-breakpoint
ALTER TABLE "notice_saves" DROP CONSTRAINT "uq_notice_save";--> statement-breakpoint
ALTER TABLE "business_feedback" ALTER COLUMN "experienceType" SET DEFAULT 'positive';--> statement-breakpoint
ALTER TABLE "business_feedback" ALTER COLUMN "isPrivateToBusinessOnly" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "business_feedback" ALTER COLUMN "moderationStatus" SET DEFAULT 'approved';--> statement-breakpoint
ALTER TABLE "business_profiles" ALTER COLUMN "contactPhone" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "accessibility_reports" ADD COLUMN "targetReference" text;--> statement-breakpoint
ALTER TABLE "business_feedback" ADD COLUMN "authorName" varchar(255);--> statement-breakpoint
ALTER TABLE "business_feedback" ADD COLUMN "rating" integer DEFAULT 5;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "logoUrl" varchar(512);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "industry" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "subcategory" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "county" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "town" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "physicalAddress" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "googleMapsUrl" varchar(512);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "yearEstablished" integer;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "ownership" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "companySize" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "registrationStatus" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "verificationStatus" varchar(64) DEFAULT 'unverified' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "socialLinks" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "servicesOffered" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "productsOffered" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "brandsCarried" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "specializations" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "pricingInfo" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "deliveryOptions" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "paymentMethods" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "languagesSpoken" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "headquarters" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "branchLocations" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "serviceCoverageAreas" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "licenses" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "certifications" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "accreditations" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "awards" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "memberships" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "coverImageUrl" varchar(512);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "primaryColor" varchar(32) DEFAULT '#0f172a';--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "secondaryColor" varchar(32) DEFAULT '#1e293b';--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "accentColor" varchar(32) DEFAULT '#f59e0b';--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "acronym" varchar(64);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "alternativeNames" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "missionVision" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "organizationType" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "legalStatus" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "country" varchar(128) DEFAULT 'Kenya';--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "region" varchar(128);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "solutionsOffered" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "industriesServed" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "customerGroupsServed" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "appointmentRequirements" varchar(255);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "responseChannels" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "digitalChannels" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "officialWebsiteVerification" varchar(255);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "complianceInfo" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "trustBadges" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "cxMetrics" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "performanceMetrics" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "relationships" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "industryPosition" varchar(255);--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "marketsServed" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "distributionNetwork" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "exportMarkets" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "procurementEligibility" text;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "faqs" json;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "rating" real DEFAULT 0;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD COLUMN "reviewCount" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "category" varchar(128);--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "requirements" json;--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "availability" varchar(128);--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "locationAvailability" varchar(255);--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "relatedDocuments" json;--> statement-breakpoint
ALTER TABLE "business_service_offerings" ADD COLUMN "relatedRegulations" json;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "digitalChannelUrl" text;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "isFullyDigital" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "baseFeeAmount" numeric(10, 2) DEFAULT '0.00';--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "feeCurrency" varchar(3) DEFAULT 'KES';--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "estProcessingDays" integer DEFAULT 1;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "requiredDocuments" json;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "commonPitfalls" json;--> statement-breakpoint
ALTER TABLE "ckm_services" ADD COLUMN "alternativeServiceIds" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "canonicalSlug" varchar(128);--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "intentType" varchar(32) DEFAULT 'transactional' NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "intentStatus" varchar(32) DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "priority" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "parentIntentSlug" varchar(128);--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "primaryCategorySlug" varchar(128);--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "relatedCategorySlugs" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "keywords" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "synonyms" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "aliases" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "naturalLanguagePhrases" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "contextHints" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "confidenceThreshold" real DEFAULT 0.85 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "disambiguationQuestions" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "searchPriority" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "boostScore" real DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "popularityScore" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "resolutionCount" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "avgConfidenceScore" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "navigationTarget" text;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "candidateJourneySlugs" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "candidateUdreRuleCodes" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "candidateKnowledgeSlugs" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "candidateInstitutionKeys" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "candidateFacilityTypes" json;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "intentVersion" varchar(32) DEFAULT '1.0.0' NOT NULL;--> statement-breakpoint
ALTER TABLE "human_intents" ADD COLUMN "schemaVersion" varchar(32) DEFAULT '2.0.0' NOT NULL;--> statement-breakpoint
ALTER TABLE "participation_responses" ADD COLUMN "verificationId" integer;--> statement-breakpoint
ALTER TABLE "participation_responses" ADD COLUMN "identityHash" varchar(128);--> statement-breakpoint
ALTER TABLE "participation_responses" ADD COLUMN "isIdentityVerified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "taxonomy_categories" ADD COLUMN "synonyms" json;--> statement-breakpoint
ALTER TABLE "taxonomy_categories" ADD COLUMN "aliases" json;--> statement-breakpoint
ALTER TABLE "taxonomy_categories" ADD COLUMN "searchKeywords" json;--> statement-breakpoint
ALTER TABLE "taxonomy_categories" ADD COLUMN "navigationMetadata" json;