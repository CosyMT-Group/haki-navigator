-- databaseIntegrity.test.ts (Stage 3 Phase 2, "every FK column in the
-- public schema has a supporting index") caught 51 foreign-key columns
-- added since the last FK-index sweep (0056) with no supporting index --
-- almost entirely the canonical organization architecture (organization_*)
-- and CIPE civic participation domain (civic_*, ussd_sessions,
-- participation_responses, response_answers, consultation_corrections)
-- tables. Unindexed FK columns mean every join/lookup on them (and every
-- ON DELETE CASCADE check) does a full table scan as these tables grow --
-- purely additive, no data touched.

CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_requested_by_user_id ON public.organization_subscriptions ("requestedByUserId");
CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_activated_by_user_id ON public.organization_subscriptions ("activatedByUserId");
CREATE INDEX IF NOT EXISTS idx_business_profiles_sector_taxonomy_id ON public.business_profiles ("sectorTaxonomyId");
CREATE INDEX IF NOT EXISTS idx_ckm_organisations_sector_taxonomy_id ON public.ckm_organisations ("sectorTaxonomyId");
CREATE INDEX IF NOT EXISTS idx_institutions_sector_taxonomy_id ON public.institutions ("sectorTaxonomyId");
CREATE INDEX IF NOT EXISTS idx_advertisement_payments_plan_id ON public.advertisement_payments ("planId");
CREATE INDEX IF NOT EXISTS idx_advertisement_payments_coupon_id ON public.advertisement_payments ("couponId");
CREATE INDEX IF NOT EXISTS idx_jurisdiction_administrative_levels_parent_id ON public.jurisdiction_administrative_levels ("parentId");
CREATE INDEX IF NOT EXISTS idx_organization_locations_country_jurisdiction_id ON public.organization_locations ("countryJurisdictionId");
CREATE INDEX IF NOT EXISTS idx_organization_jurisdiction_coverage_jurisdiction_id ON public.organization_jurisdiction_coverage ("jurisdictionId");
CREATE INDEX IF NOT EXISTS idx_organization_services_taxonomy_node_id ON public.organization_services ("taxonomyNodeId");
CREATE INDEX IF NOT EXISTS idx_organization_services_location_id ON public.organization_services ("locationId");
CREATE INDEX IF NOT EXISTS idx_organization_contacts_location_id ON public.organization_contacts ("locationId");
CREATE INDEX IF NOT EXISTS idx_organization_identifiers_jurisdiction_id ON public.organization_identifiers ("jurisdictionId");
CREATE INDEX IF NOT EXISTS idx_organization_merge_map_canonical_organization_id ON public.organization_merge_map ("canonicalOrganizationId");
CREATE INDEX IF NOT EXISTS idx_organization_government_level_links_government_level_id ON public.organization_government_level_links ("governmentLevelId");
CREATE INDEX IF NOT EXISTS idx_civic_polls_created_by_user_id ON public.civic_polls ("createdByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_polls_published_by_user_id ON public.civic_polls ("publishedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_poll_corrections_corrected_by_user_id ON public.civic_poll_corrections ("correctedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_poll_audit_events_actor_user_id ON public.civic_poll_audit_events ("actorUserId");
CREATE INDEX IF NOT EXISTS idx_civic_research_projects_organization_id ON public.civic_research_projects ("organizationId");
CREATE INDEX IF NOT EXISTS idx_civic_research_projects_created_by_user_id ON public.civic_research_projects ("createdByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_research_project_transfers_research_project_id ON public.civic_research_project_transfers ("researchProjectId");
CREATE INDEX IF NOT EXISTS idx_civic_research_project_transfers_from_organization_id ON public.civic_research_project_transfers ("fromOrganizationId");
CREATE INDEX IF NOT EXISTS idx_civic_research_project_transfers_to_organization_id ON public.civic_research_project_transfers ("toOrganizationId");
CREATE INDEX IF NOT EXISTS idx_civic_research_project_transfers_transferred_by_user_id ON public.civic_research_project_transfers ("transferredByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_research_project_audit_events_actor_user_id ON public.civic_research_project_audit_events ("actorUserId");
CREATE INDEX IF NOT EXISTS idx_ussd_sessions_selected_project_id ON public.ussd_sessions ("selectedProjectId");
CREATE INDEX IF NOT EXISTS idx_ussd_sessions_selected_poll_id ON public.ussd_sessions ("selectedPollId");
CREATE INDEX IF NOT EXISTS idx_civic_engagement_index_organization_id ON public.civic_engagement_index ("organizationId");
CREATE INDEX IF NOT EXISTS idx_participation_responses_consultation_id ON public.participation_responses ("consultationId");
CREATE INDEX IF NOT EXISTS idx_response_answers_response_id ON public.response_answers ("responseId");
CREATE INDEX IF NOT EXISTS idx_response_answers_question_id ON public.response_answers ("questionId");
CREATE INDEX IF NOT EXISTS idx_consultation_corrections_corrected_by_user_id ON public.consultation_corrections ("correctedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_surveys_created_by_user_id ON public.civic_surveys ("createdByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_surveys_research_project_id ON public.civic_surveys ("researchProjectId");
CREATE INDEX IF NOT EXISTS idx_civic_surveys_published_by_user_id ON public.civic_surveys ("publishedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_survey_responses_respondent_id ON public.civic_survey_responses ("respondentId");
CREATE INDEX IF NOT EXISTS idx_civic_survey_answers_question_id ON public.civic_survey_answers ("questionId");
CREATE INDEX IF NOT EXISTS idx_civic_survey_aggregates_published_by ON public.civic_survey_aggregates ("publishedBy");
CREATE INDEX IF NOT EXISTS idx_civic_survey_corrections_corrected_by_user_id ON public.civic_survey_corrections ("correctedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_survey_audit_events_actor_user_id ON public.civic_survey_audit_events ("actorUserId");
CREATE INDEX IF NOT EXISTS idx_civic_petition_signatures_signer_user_id ON public.civic_petition_signatures ("signerUserId");
CREATE INDEX IF NOT EXISTS idx_civic_petition_corrections_corrected_by_user_id ON public.civic_petition_corrections ("correctedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_petition_audit_events_actor_user_id ON public.civic_petition_audit_events ("actorUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearings_created_by_user_id ON public.civic_hearings ("createdByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearings_published_by_user_id ON public.civic_hearings ("publishedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearing_registrations_registrant_user_id ON public.civic_hearing_registrations ("registrantUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearing_minutes_published_by_user_id ON public.civic_hearing_minutes ("publishedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearing_corrections_corrected_by_user_id ON public.civic_hearing_corrections ("correctedByUserId");
CREATE INDEX IF NOT EXISTS idx_civic_hearing_audit_events_actor_user_id ON public.civic_hearing_audit_events ("actorUserId");
