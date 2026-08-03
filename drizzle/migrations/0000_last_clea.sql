CREATE TABLE "accessibility_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"targetType" text NOT NULL,
	"targetId" integer NOT NULL,
	"accessibilityType" text NOT NULL,
	"issueDescription" text NOT NULL,
	"suggestedImprovement" text,
	"status" text DEFAULT 'reported' NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "action_completions" (
	"id" serial PRIMARY KEY NOT NULL,
	"journeyId" integer NOT NULL,
	"nodeId" integer NOT NULL,
	"userId" integer NOT NULL,
	"completedAt" timestamp DEFAULT now() NOT NULL,
	"notes" text,
	"wasBlocked" boolean DEFAULT false,
	"blockReason" text
);
--> statement-breakpoint
CREATE TABLE "active_journeys" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"forMemberId" integer,
	"templateId" integer NOT NULL,
	"resumeCode" varchar(8) NOT NULL,
	"state" text DEFAULT 'S2_JOURNEY_PRESENTED' NOT NULL,
	"currentNodeId" integer,
	"situationText" text,
	"userAnswers" json,
	"notes" text,
	"isActive" boolean DEFAULT true NOT NULL,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "active_journeys_resumeCode_unique" UNIQUE("resumeCode")
);
--> statement-breakpoint
CREATE TABLE "aggregate_publications" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"publishedAt" timestamp DEFAULT now(),
	"aggregateJson" json NOT NULL,
	"responseCount" integer NOT NULL,
	"methodologyNotes" text,
	"publishedBy" integer
);
--> statement-breakpoint
CREATE TABLE "business_claims" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer NOT NULL,
	"userId" integer NOT NULL,
	"claimDescription" text,
	"evidenceUrl" varchar(512),
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewedBy" integer,
	"reviewedAt" timestamp,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "business_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer NOT NULL,
	"submittedByUserId" integer,
	"experienceType" text DEFAULT 'neutral' NOT NULL,
	"feedbackText" text NOT NULL,
	"isPrivateToBusinessOnly" boolean DEFAULT true NOT NULL,
	"isAnonymous" boolean DEFAULT false NOT NULL,
	"moderationStatus" text DEFAULT 'pending' NOT NULL,
	"submittedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "business_moderation_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer,
	"feedbackId" integer,
	"moderatorId" integer NOT NULL,
	"action" text NOT NULL,
	"reason" text,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "business_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"tradingName" varchar(255),
	"slug" varchar(255) NOT NULL,
	"category" varchar(128) NOT NULL,
	"area" varchar(128) NOT NULL,
	"description" text,
	"operatingHours" varchar(255),
	"contactEmail" varchar(320),
	"contactPhone" varchar(32),
	"websiteUrl" varchar(512),
	"accessibilityInfo" text,
	"claimedByUserId" integer,
	"claimStatus" text DEFAULT 'unclaimed' NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "business_profiles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "business_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"feedbackId" integer NOT NULL,
	"respondedByUserId" integer NOT NULL,
	"responseText" text NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "business_service_offerings" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer NOT NULL,
	"offeringName" varchar(255) NOT NULL,
	"description" text,
	"priceRangeLabel" varchar(128),
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ckm_administrative_areas" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"name" varchar(255) NOT NULL,
	"areaType" text DEFAULT 'county' NOT NULL,
	"parentSlug" varchar(128),
	"code" varchar(32),
	"population" integer,
	"lat" numeric(10, 7),
	"lng" numeric(10, 7),
	"translations" json,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_administrative_areas_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_analytics_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"eventType" text NOT NULL,
	"entityType" varchar(64),
	"entityId" integer,
	"entitySlug" varchar(128),
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"anonymisedRegion" varchar(128),
	"sessionId" varchar(64),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_appeals" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"complaintId" integer,
	"caseId" integer,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"groundsForAppeal" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"filedAt" timestamp,
	"decidedAt" timestamp,
	"decisionNotes" text,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_cases" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"workflowId" integer,
	"workflowSlug" varchar(128),
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"status" text DEFAULT 'not_started' NOT NULL,
	"currentStepOrder" integer DEFAULT 0 NOT NULL,
	"blockReason" text,
	"completedAt" timestamp,
	"notes" text,
	"evidenceJson" json,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_complaints" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"organisationId" integer,
	"workflowId" integer,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"subject" varchar(512) NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"referenceNumber" varchar(64),
	"resolutionNotes" text,
	"resolvedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"contactType" text DEFAULT 'phone' NOT NULL,
	"value" text NOT NULL,
	"label" text,
	"isTollFree" boolean DEFAULT false NOT NULL,
	"isEmergency" boolean DEFAULT false NOT NULL,
	"operatingHours" text,
	"responseStatus" text DEFAULT 'live' NOT NULL,
	"isPreferred" boolean DEFAULT false NOT NULL,
	"lastConfirmedAt" timestamp,
	"verifiedBy" text,
	"organisationId" integer,
	"locationId" integer,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_jurisdictions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(16) NOT NULL,
	"name" text NOT NULL,
	"type" text DEFAULT 'country' NOT NULL,
	"parentCode" varchar(16),
	"currency" varchar(8) DEFAULT 'KES' NOT NULL,
	"languages" text DEFAULT '["en"]' NOT NULL,
	"timezone" varchar(64) DEFAULT 'Africa/Nairobi' NOT NULL,
	"isPlatformActive" boolean DEFAULT true NOT NULL,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_jurisdictions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "ckm_knowledge_articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"body" text NOT NULL,
	"plainLanguageVersion" text,
	"faqs" json,
	"relatedLawIds" json,
	"relatedWorkflowIds" json,
	"relatedOrganisationIds" json,
	"mediaUrls" json,
	"downloadUrls" json,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_knowledge_articles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_laws" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"title" text NOT NULL,
	"citation" varchar(256) NOT NULL,
	"lawType" text DEFAULT 'act' NOT NULL,
	"effectiveDate" date,
	"status" text DEFAULT 'active' NOT NULL,
	"summary" text NOT NULL,
	"fullTextUrl" text,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_laws_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_life_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"urgency" text DEFAULT 'anytime' NOT NULL,
	"icon" varchar(64),
	"relatedWorkflowIds" json,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_life_events_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"name" text NOT NULL,
	"locationType" text DEFAULT 'office' NOT NULL,
	"addressStreet" text,
	"addressCity" text NOT NULL,
	"addressCounty" text,
	"addressCountry" varchar(64) DEFAULT 'Kenya' NOT NULL,
	"lat" numeric(10, 7),
	"lng" numeric(10, 7),
	"administrativeArea" varchar(128),
	"openingHoursJson" json,
	"accessibilityJson" json,
	"operationalInsightsJson" json,
	"isEmergencyAccessible" boolean DEFAULT false NOT NULL,
	"organisationId" integer,
	"googleMapsUrl" text,
	"offlineDirections" text,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_locations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"notificationType" text DEFAULT 'alert' NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"deliveryChannel" text DEFAULT 'in_app' NOT NULL,
	"isRead" boolean DEFAULT false NOT NULL,
	"entityType" varchar(64),
	"entityId" integer,
	"actionUrl" varchar(512),
	"scheduledAt" timestamp,
	"sentAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_offline_packs" (
	"id" serial PRIMARY KEY NOT NULL,
	"version" varchar(32) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"sizeKb" integer DEFAULT 0 NOT NULL,
	"includedWorkflowIds" json,
	"includedEmergencyIds" json,
	"includedContactIds" json,
	"generatedAt" timestamp DEFAULT now() NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_organisations" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"name" text NOT NULL,
	"acronym" varchar(32),
	"orgType" text DEFAULT 'government' NOT NULL,
	"description" text,
	"registrationNumber" varchar(128),
	"status" text DEFAULT 'active' NOT NULL,
	"website" text,
	"logoUrl" text,
	"parentOrganisationId" integer,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_organisations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_services" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"serviceType" text DEFAULT 'administrative' NOT NULL,
	"availability" text DEFAULT 'available' NOT NULL,
	"organisationId" integer,
	"workflowId" integer,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_services_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ckm_verification_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"entityType" varchar(64) NOT NULL,
	"entityId" integer NOT NULL,
	"entitySlug" varchar(128),
	"status" text DEFAULT 'pending' NOT NULL,
	"verifiedBy" varchar(255),
	"notes" text,
	"requestedAt" timestamp DEFAULT now() NOT NULL,
	"resolvedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "ckm_workflow_steps" (
	"id" serial PRIMARY KEY NOT NULL,
	"workflowId" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"stepOrder" integer DEFAULT 0 NOT NULL,
	"isMandatory" boolean DEFAULT true NOT NULL,
	"actionType" text DEFAULT 'submit' NOT NULL,
	"timeEstimate" varchar(128),
	"institution" text,
	"requiredDocumentsJson" json,
	"feesJson" json,
	"commonFailures" json,
	"officialUrl" text,
	"provenanceSource" text,
	"lastVerifiedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ckm_workflows" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"jurisdictionCode" varchar(16) DEFAULT 'KE' NOT NULL,
	"title" text NOT NULL,
	"situation" text NOT NULL,
	"purpose" text NOT NULL,
	"eligibility" text,
	"estimatedDays" integer,
	"expectedOutputs" json,
	"citizenRights" text,
	"citizenObligations" text,
	"warnings" json,
	"dos" json,
	"donts" json,
	"completionCriteria" text,
	"officialFeesJson" json,
	"riskIndicators" json,
	"successIndicators" json,
	"faqs" json,
	"sourceReferences" json,
	"offlineAvailable" boolean DEFAULT false NOT NULL,
	"trackingSupported" boolean DEFAULT true NOT NULL,
	"notificationSupported" boolean DEFAULT true NOT NULL,
	"taxonomyCategorySlug" varchar(128),
	"domainTag" varchar(64),
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"lastVerifiedAt" timestamp,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ckm_workflows_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "consultation_audit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"actorId" integer NOT NULL,
	"eventType" varchar(128) NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "consultation_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"questionNumber" integer NOT NULL,
	"questionText" text NOT NULL,
	"questionType" text DEFAULT 'text' NOT NULL,
	"optionsJson" json,
	"isRequired" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "consultations" (
	"id" serial PRIMARY KEY NOT NULL,
	"creatorId" integer NOT NULL,
	"title" varchar(512) NOT NULL,
	"slug" varchar(512) NOT NULL,
	"description" text,
	"mode" text DEFAULT 'community_pulse' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"collectionWindowStart" timestamp,
	"collectionWindowEnd" timestamp,
	"minimumAggregationThreshold" integer DEFAULT 10 NOT NULL,
	"isAnonymousAllowed" boolean DEFAULT true NOT NULL,
	"privacyNoticeText" text,
	"methodologyNotes" text,
	"verifiedIssuerId" integer,
	"verifiedIssuerName" varchar(255),
	"mandateSource" varchar(512),
	"officialMandateUrl" varchar(512),
	"officialDeadlineTimezone" varchar(64),
	"accessibilityPlan" text,
	"offlineEntryAllowed" boolean DEFAULT false NOT NULL,
	"governanceApprovalRef" varchar(255),
	"dataGovernanceApprovedAt" timestamp,
	"dataGovernanceApprovedBy" integer,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "consultations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "conversation_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"sessionId" varchar(64) NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"turnType" varchar(32),
	"groundingRef" text,
	"journeyId" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "correction_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"institutionId" integer NOT NULL,
	"relatedEntityType" varchar(64),
	"relatedEntityId" integer,
	"requestDescription" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"requestedBy" integer,
	"reviewedBy" integer,
	"reviewedAt" timestamp,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "delegations" (
	"id" serial PRIMARY KEY NOT NULL,
	"delegatorId" integer NOT NULL,
	"delegateId" integer NOT NULL,
	"scope" json NOT NULL,
	"expiresAt" timestamp,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "emergency_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" varchar(64) NOT NULL,
	"phone" text NOT NULL,
	"altPhone" text,
	"description" text,
	"county" varchar(100),
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"journeyId" integer,
	"nodeId" integer,
	"type" text NOT NULL,
	"message" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "founder_workspaces" (
	"id" serial PRIMARY KEY NOT NULL,
	"ownerId" integer NOT NULL,
	"slug" varchar(128) NOT NULL,
	"title" varchar(255) NOT NULL,
	"subtitle" varchar(512),
	"templateId" varchar(64) DEFAULT 'haki-navigator-v1' NOT NULL,
	"isArchived" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "founder_workspaces_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "household_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"ownerId" integer NOT NULL,
	"memberName" text NOT NULL,
	"relationship" varchar(64) NOT NULL,
	"dateOfBirth" varchar(20),
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inclusion_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"preferredLanguage" varchar(10) DEFAULT 'sw',
	"readingLevel" text DEFAULT 'intermediate',
	"assistiveTechUsed" text,
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "inclusion_profiles_userId_unique" UNIQUE("userId")
);
--> statement-breakpoint
CREATE TABLE "inclusive_content_variants" (
	"id" serial PRIMARY KEY NOT NULL,
	"originalContentType" varchar(64) NOT NULL,
	"originalContentId" integer NOT NULL,
	"variantType" text NOT NULL,
	"variantContent" text NOT NULL,
	"language" varchar(10) DEFAULT 'sw',
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "institution_county_offices" (
	"id" serial PRIMARY KEY NOT NULL,
	"institutionKey" varchar(128) NOT NULL,
	"institutionName" text NOT NULL,
	"county" varchar(100) NOT NULL,
	"officeAddress" text,
	"phoneNumber" text,
	"altPhoneNumber" text,
	"officeHours" text,
	"trafficLevel" text DEFAULT 'moderate',
	"avgWaitMinutes" integer,
	"serviceRate" integer,
	"bestTimeToVisit" text,
	"peakHours" text,
	"isHeadOffice" boolean DEFAULT false NOT NULL,
	"website" text,
	"notes" text,
	"lastVerifiedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "institution_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"institutionId" integer NOT NULL,
	"relatedEntityType" text DEFAULT 'other' NOT NULL,
	"relatedEntityId" integer,
	"responseText" text NOT NULL,
	"respondedBy" integer,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "institutions" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"institutionType" text DEFAULT 'other' NOT NULL,
	"description" text,
	"websiteUrl" varchar(512),
	"logoUrl" varchar(512),
	"adminUserId" integer,
	"isVerified" boolean DEFAULT false NOT NULL,
	"verifiedAt" timestamp,
	"verifiedBy" integer,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "institutions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "journey_nodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"templateId" integer NOT NULL,
	"stepNumber" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"institution" text NOT NULL,
	"institutionType" varchar(64),
	"requiredDocuments" json NOT NULL,
	"fees" json,
	"estimatedDays" integer,
	"deadline" text,
	"commonFailureModes" json,
	"tips" json,
	"officeAddress" text,
	"officeHours" text,
	"phoneNumber" text,
	"website" text,
	"bestTimeToVisit" text,
	"peakHours" text,
	"sourceUrl" text,
	"sourceName" text,
	"verificationTier" text DEFAULT 'verified',
	"lastVerifiedAt" timestamp DEFAULT now() NOT NULL,
	"isBranchPoint" boolean DEFAULT false,
	"branchCondition" text,
	"nextNodeIds" json,
	"isOptional" boolean DEFAULT false,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journey_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"title" text NOT NULL,
	"domain" varchar(64) NOT NULL,
	"situationTriggers" json NOT NULL,
	"description" text NOT NULL,
	"jurisdiction" varchar(64) DEFAULT 'KE' NOT NULL,
	"estimatedDays" integer,
	"complexity" text DEFAULT 'moderate',
	"tags" json,
	"isActive" boolean DEFAULT true NOT NULL,
	"lastVerifiedAt" timestamp DEFAULT now() NOT NULL,
	"verifiedBy" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "journey_templates_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "metric_observations" (
	"id" serial PRIMARY KEY NOT NULL,
	"metricDefinitionId" integer NOT NULL,
	"observedValue" numeric(12, 4) NOT NULL,
	"observationDate" date NOT NULL,
	"collectionPeriodStart" date,
	"collectionPeriodEnd" date,
	"sampleSize" integer,
	"dataQualityState" text DEFAULT 'raw' NOT NULL,
	"sourceNote" text,
	"recordedBy" integer,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "moderation_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"reportedBy" integer,
	"reportType" text DEFAULT 'other' NOT NULL,
	"description" text,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewedBy" integer,
	"reviewedAt" timestamp,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notice_reads" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"userId" integer NOT NULL,
	"readAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notice_review_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"reviewerId" integer NOT NULL,
	"action" text NOT NULL,
	"notes" text,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notice_saves" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"userId" integer NOT NULL,
	"savedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notice_sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"shortName" varchar(64),
	"authorityType" text DEFAULT 'government' NOT NULL,
	"websiteUrl" varchar(512),
	"logoUrl" varchar(512),
	"isVerified" boolean DEFAULT false NOT NULL,
	"verifiedAt" timestamp,
	"verifiedBy" integer,
	"notes" text,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notice_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"tag" varchar(128) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notice_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"versionNumber" integer DEFAULT 1 NOT NULL,
	"changeDescription" text,
	"snapshotJson" json,
	"createdBy" integer,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"id" serial PRIMARY KEY NOT NULL,
	"sourceId" integer NOT NULL,
	"title" varchar(512) NOT NULL,
	"slug" varchar(512) NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"headline" text NOT NULL,
	"plainLanguageSummary" text,
	"bodyHtml" text,
	"originalUrl" varchar(512),
	"publicationDate" date,
	"effectiveDate" date,
	"deadlineDate" date,
	"affectedGroups" text,
	"whatChanged" text,
	"previousPosition" text,
	"whatToDoNext" text,
	"verificationStatus" text DEFAULT 'unverified' NOT NULL,
	"reviewedBy" integer,
	"reviewedAt" timestamp,
	"supersededById" integer,
	"isPublished" boolean DEFAULT false NOT NULL,
	"publishedAt" timestamp,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "notices_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "offline_response_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"enteredByUserId" integer NOT NULL,
	"respondentReference" varchar(128),
	"provenanceNote" text,
	"submittedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "opportunities" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"description" text NOT NULL,
	"eligibility" json NOT NULL,
	"targetDomains" json,
	"targetLifeStages" json,
	"amount" text,
	"currency" varchar(8) DEFAULT 'KES',
	"deadline" varchar(64),
	"applicationUrl" text,
	"contactEmail" text,
	"contactPhone" text,
	"county" varchar(100),
	"jurisdiction" varchar(8) DEFAULT 'KE',
	"isActive" boolean DEFAULT true NOT NULL,
	"lastVerifiedAt" timestamp DEFAULT now() NOT NULL,
	"sourceName" text,
	"sourceUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participation_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"consultationId" integer NOT NULL,
	"respondentId" integer,
	"sessionToken" varchar(128),
	"isAnonymous" boolean DEFAULT false NOT NULL,
	"submittedAt" timestamp DEFAULT now(),
	"ipHash" varchar(64),
	"consentGiven" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partner_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"partnerId" integer NOT NULL,
	"name" varchar(255),
	"address" text NOT NULL,
	"county" varchar(100) NOT NULL,
	"subCounty" varchar(100),
	"latitude" numeric(10, 8),
	"longitude" numeric(11, 8),
	"phone" varchar(50),
	"email" varchar(255),
	"operatingHours" json,
	"isPrimary" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"partnerId" integer NOT NULL,
	"userId" integer NOT NULL,
	"rating" integer NOT NULL,
	"comment" text,
	"isVerifiedStay" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_services" (
	"id" serial PRIMARY KEY NOT NULL,
	"partnerId" integer NOT NULL,
	"serviceName" varchar(255) NOT NULL,
	"serviceDescription" text,
	"costType" text DEFAULT 'free' NOT NULL,
	"costAmount" numeric(15, 2),
	"costNotes" text,
	"timelineEstimate" varchar(255),
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "platform_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"rating" integer NOT NULL,
	"category" varchar(100),
	"comment" text,
	"isPublic" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "resource_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"iconName" varchar(50),
	"createdAt" timestamp DEFAULT now(),
	CONSTRAINT "resource_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "resource_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	CONSTRAINT "resource_tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"categoryId" integer NOT NULL,
	"title" varchar(512) NOT NULL,
	"slug" varchar(512) NOT NULL,
	"description" text,
	"resourceType" text DEFAULT 'guide' NOT NULL,
	"content" text,
	"fileUrl" varchar(512),
	"fileSize" integer,
	"fileFormat" varchar(10),
	"isFeatured" boolean DEFAULT false NOT NULL,
	"viewCount" integer DEFAULT 0 NOT NULL,
	"downloadCount" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "resources_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "resources_to_tags" (
	"resourceId" integer NOT NULL,
	"tagId" integer NOT NULL,
	CONSTRAINT "resources_to_tags_resourceId_tagId_pk" PRIMARY KEY("resourceId","tagId")
);
--> statement-breakpoint
CREATE TABLE "response_answers" (
	"id" serial PRIMARY KEY NOT NULL,
	"responseId" integer NOT NULL,
	"questionId" integer NOT NULL,
	"answerText" text,
	"answerChoicesJson" json
);
--> statement-breakpoint
CREATE TABLE "response_receipts" (
	"id" serial PRIMARY KEY NOT NULL,
	"responseId" integer NOT NULL,
	"receiptCode" varchar(64) NOT NULL,
	"issuedAt" timestamp DEFAULT now(),
	CONSTRAINT "response_receipts_responseId_unique" UNIQUE("responseId"),
	CONSTRAINT "response_receipts_receiptCode_unique" UNIQUE("receiptCode")
);
--> statement-breakpoint
CREATE TABLE "roadmap_stages" (
	"id" serial PRIMARY KEY NOT NULL,
	"workspaceId" integer NOT NULL,
	"stageNumber" integer NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"objective" text,
	"estimatedTimelineLabel" varchar(128) DEFAULT 'Planning estimate: to verify',
	"costStatusLabel" varchar(128) DEFAULT 'KSh — to verify',
	"status" text DEFAULT 'not_started' NOT NULL,
	"unlockedAt" timestamp,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roadmap_tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"stageId" integer NOT NULL,
	"workspaceId" integer NOT NULL,
	"taskOrder" integer DEFAULT 0 NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"evidencePrompt" text,
	"isRequired" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'not_started' NOT NULL,
	"completedAt" timestamp,
	"completedBy" integer,
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_catalogue" (
	"id" serial PRIMARY KEY NOT NULL,
	"institutionId" integer NOT NULL,
	"serviceName" varchar(255) NOT NULL,
	"serviceDescription" text,
	"serviceCategory" varchar(128),
	"statedDeliveryTimeLabel" varchar(128),
	"operatingHours" varchar(255),
	"serviceChannel" text DEFAULT 'in_person' NOT NULL,
	"officialSourceUrl" varchar(512),
	"lastVerifiedAt" timestamp,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "service_metric_definitions" (
	"id" serial PRIMARY KEY NOT NULL,
	"institutionId" integer NOT NULL,
	"metricName" varchar(255) NOT NULL,
	"metricDescription" text,
	"unit" varchar(64),
	"collectionMethod" text DEFAULT 'self_reported' NOT NULL,
	"methodology" text,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "service_partners" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"partnerType" text DEFAULT 'other' NOT NULL,
	"description" text,
	"websiteUrl" varchar(512),
	"logoUrl" varchar(512),
	"isVerified" boolean DEFAULT false NOT NULL,
	"verificationDate" timestamp,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "service_partners_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "stage_gates" (
	"id" serial PRIMARY KEY NOT NULL,
	"workspaceId" integer NOT NULL,
	"fromStageNumber" integer NOT NULL,
	"toStageNumber" integer NOT NULL,
	"gateType" text DEFAULT 'all_required_tasks' NOT NULL,
	"isSatisfied" boolean DEFAULT false NOT NULL,
	"satisfiedAt" timestamp,
	"satisfiedBy" integer,
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_tickets" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"subject" varchar(255) NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "task_evidence" (
	"id" serial PRIMARY KEY NOT NULL,
	"taskId" integer NOT NULL,
	"workspaceId" integer NOT NULL,
	"uploadedBy" integer NOT NULL,
	"evidenceType" text DEFAULT 'note' NOT NULL,
	"title" varchar(255) NOT NULL,
	"content" text,
	"storageKey" varchar(512),
	"mimeType" varchar(128),
	"isConfidential" boolean DEFAULT true NOT NULL,
	"isSuperseded" boolean DEFAULT false NOT NULL,
	"supersededBy" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taxonomy_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"parentSlug" varchar(128),
	"jurisdiction" varchar(8) DEFAULT 'KE' NOT NULL,
	"label" text NOT NULL,
	"description" text,
	"icon" varchar(64) DEFAULT 'compass' NOT NULL,
	"colorToken" varchar(64) DEFAULT 'blue' NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"isPinned" boolean DEFAULT false NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"exampleQuery" text,
	"journeyDomain" varchar(64),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "taxonomy_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "taxonomy_user_pins" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"categorySlug" varchar(128) NOT NULL,
	"pinnedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taxonomy_user_recents" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"categorySlug" varchar(128) NOT NULL,
	"accessedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ticket_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"ticketId" integer NOT NULL,
	"senderId" integer NOT NULL,
	"message" text NOT NULL,
	"isAdminMessage" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" text DEFAULT 'user' NOT NULL,
	"county" varchar(100),
	"lifeStage" varchar(64),
	"preferredLanguage" varchar(16) DEFAULT 'en',
	"phoneNumber" varchar(20),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
CREATE TABLE "verification_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"nodeId" integer,
	"templateId" integer,
	"requestedBy" integer NOT NULL,
	"assignedTo" integer,
	"priority" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"notes" text,
	"resolvedNotes" text,
	"resolvedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_audit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"workspaceId" integer NOT NULL,
	"actorId" integer NOT NULL,
	"eventType" varchar(64) NOT NULL,
	"entityType" varchar(64),
	"entityId" integer,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"workspaceId" integer NOT NULL,
	"userId" integer NOT NULL,
	"role" text DEFAULT 'collaborator' NOT NULL,
	"invitedBy" integer,
	"acceptedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
