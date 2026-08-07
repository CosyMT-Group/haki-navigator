# Haki Navigator: Master Symbol-Level Forensic Audit Report

## 1. Executive Summary

| Metric | Count |
| :--- | :--- |
| Total Files Scanned | 307 |
| Reachable Files | 240 |
| Unreachable Files | 79 |
| Total Database Tables | 102 |
| Total SQL Migrations | 117 |


## 2. Institutional Memory (Database Forensic)

### 2.1 Table Usage & Ownership
| Table Name | Drizzle Variable | Usage in Routers |
| :--- | :--- | :--- |
| `users` | `users` | admin.ts, household.ts, profile.ts, situation.ts, founder.ts |
| `household_members` | `householdMembers` | household.ts |
| `delegations` | `delegations` | household.ts |
| `journey_templates` | `journeyTemplates` | admin.ts, journey.ts, situation.ts, humanIntent.ts, analytics.ts, pel.ts |
| `journey_nodes` | `journeyNodes` | admin.ts, journey.ts, citizen.ts, pel.ts |
| `active_journeys` | `activeJourneys` | admin.ts, journey.ts, analytics.ts |
| `action_completions` | `actionCompletions` | journey.ts |
| `opportunities` | `opportunities` | opportunity.ts, situation.ts, cipe.ts |
| `conversation_messages` | `conversationMessages` | situation.ts |
| `feedback` | `feedback` | admin.ts, feedback.ts, ops.ts, businesses.ts, founder.ts, analytics.ts, cipe.ts, notifications.ts |
| `verification_requests` | `verificationRequests` | admin.ts |
| `institution_county_offices` | `institutionCountyOffices` | journey.ts, situation.ts |
| `emergency_contacts` | `emergencyContacts` | emergency.ts, situation.ts |
| `taxonomy_categories` | `taxonomyCategories` | emergency.ts, situation.ts, taxonomy.ts, udre.ts |
| `human_intents` | `humanIntents` | situation.ts, humanIntent.ts |
| `human_intent_mappings` | `humanIntentMappings` | humanIntent.ts |
| `taxonomy_user_recents` | `taxonomyUserRecents` | taxonomy.ts |
| `taxonomy_user_pins` | `taxonomyUserPins` | taxonomy.ts |
| `ckm_jurisdictions` | `ckmJurisdictions` | ckm.ts, offline.ts |
| `ckm_organisations` | `ckmOrganisations` | ckm.ts, offline.ts, humanIntent.ts, citizen.ts, pel.ts |
| `ckm_locations` | `ckmLocations` | ckm.ts, humanIntent.ts, citizen.ts, pel.ts |
| `ckm_contacts` | `ckmContacts` | ckm.ts |
| `ckm_laws` | `ckmLaws` | ckm.ts, offline.ts, situation.ts, humanIntent.ts, pel.ts |
| `ckm_workflows` | `ckmWorkflows` | ckm.ts, emergency.ts, offline.ts, udre.ts |
| `ckm_workflow_steps` | `ckmWorkflowSteps` | ckm.ts, humanIntent.ts, citizen.ts |
| `ckm_services` | `ckmServices` | ckm.ts, humanIntent.ts, citizen.ts, pel.ts |
| `ckm_entity_performance_rankings` | `ckmEntityPerformanceRankings` | citizen.ts |
| `ckm_life_events` | `ckmLifeEvents` | ckm.ts, offline.ts, udre.ts |
| `ckm_knowledge_articles` | `ckmKnowledgeArticles` | ckm.ts, offline.ts, situation.ts, udre.ts, humanIntent.ts, pel.ts |
| `ckm_offline_packs` | `ckmOfflinePacks` | ckm.ts, offline.ts |
| `ckm_administrative_areas` | `ckmAdministrativeAreas` | None |
| `ckm_cases` | `ckmCases` | None |
| `ckm_complaints` | `ckmComplaints` | None |
| `ckm_appeals` | `ckmAppeals` | None |
| `ckm_analytics_records` | `ckmAnalyticsRecords` | None |
| `ckm_verification_records` | `ckmVerificationRecords` | citizen.ts |
| `ckm_notifications` | `ckmNotifications` | None |
| `platform_notifications` | `platformNotifications` | notifications.ts |
| `business_announcements` | `businessAnnouncements` | None |
| `founder_workspaces` | `founderWorkspaces` | founder.ts |
| `workspace_members` | `workspaceMembers` | founder.ts |
| `roadmap_stages` | `roadmapStages` | founder.ts |
| `roadmap_tasks` | `roadmapTasks` | founder.ts |
| `task_evidence` | `taskEvidence` | founder.ts |
| `stage_gates` | `stageGates` | founder.ts |
| `workspace_audit_events` | `workspaceAuditEvents` | founder.ts |
| `notice_sources` | `noticeSources` | notices.ts |
| `notices` | `notices` | admin.ts, situation.ts, notices.ts, cipe.ts, notifications.ts |
| `notice_versions` | `noticeVersions` | notices.ts |
| `notice_tags` | `noticeTags` | None |
| `notice_reads` | `noticeReads` | notices.ts |
| `notice_saves` | `noticeSaves` | notices.ts |
| `notice_review_events` | `noticeReviewEvents` | notices.ts |
| `consultations` | `consultations` | participation.ts, cipe.ts |
| `consultation_audit_events` | `consultationAuditEvents` | participation.ts |
| `offline_response_records` | `offlineResponseRecords` | participation.ts |
| `consultation_questions` | `consultationQuestions` | participation.ts |
| `participation_responses` | `participationResponses` | participation.ts, cipe.ts |
| `response_answers` | `responseAnswers` | participation.ts |
| `response_receipts` | `responseReceipts` | participation.ts |
| `moderation_reports` | `moderationReports` | participation.ts |
| `aggregate_publications` | `aggregatePublications` | participation.ts |
| `cipe_discussions` | `cipeDiscussions` | cipe.ts |
| `cipe_memoranda` | `cipeMemoranda` | cipe.ts |
| `cipe_identity_verifications` | `cipeIdentityVerifications` | participation.ts, cipe.ts |
| `cipe_analytics_daily` | `cipeAnalyticsDaily` | cipe.ts |
| `service_partners` | `servicePartners` | partners.ts |
| `partner_locations` | `partnerLocations` | partners.ts |
| `partner_services` | `partnerServices` | partners.ts |
| `partner_reviews` | `partnerReviews` | partners.ts |
| `resource_categories` | `resourceCategories` | resources.ts |
| `resources` | `resources` | situation.ts, founder.ts, resources.ts, analytics.ts |
| `resource_tags` | `resourceTags` | resources.ts |
| `resources_to_tags` | `resourcesToTags` | resources.ts |
| `support_tickets` | `supportTickets` | support.ts |
| `ticket_messages` | `ticketMessages` | support.ts |
| `platform_feedback` | `platformFeedback` | support.ts |
| `institutions` | `institutions` | situation.ts, institutions.ts, cipe.ts, pel.ts |
| `service_catalogue` | `serviceCatalogue` | institutions.ts |
| `service_metric_definitions` | `serviceMetricDefinitions` | institutions.ts |
| `metric_observations` | `metricObservations` | institutions.ts, citizen.ts |
| `institution_responses` | `institutionResponses` | None |
| `correction_requests` | `correctionRequests` | None |
| `business_profiles` | `businessProfiles` | businesses.ts, notifications.ts |
| `business_claims` | `businessClaims` | businesses.ts |
| `business_service_offerings` | `businessServiceOfferings` | businesses.ts |
| `business_feedback` | `businessFeedback` | businesses.ts |
| `business_inquiries` | `businessInquiries` | businesses.ts |
| `business_responses` | `businessResponses` | businesses.ts |
| `business_moderation_events` | `businessModerationEvents` | businesses.ts |
| `accessibility_reports` | `accessibilityReports` | accessibility.ts |
| `inclusion_profiles` | `inclusionProfiles` | accessibility.ts |
| `inclusive_content_variants` | `inclusiveContentVariants` | accessibility.ts |
| `official_documents` | `officialDocuments` | None |
| `service_quality_scores` | `serviceQualityScores` | None |
| `national_relationship_graph` | `nationalRelationshipGraph` | situation.ts |
| `knowledge_governance_logs` | `knowledgeGovernanceLogs` | None |
| `analytics_events` | `analyticsEvents` | analytics.ts |
| `report_snapshots` | `reportSnapshots` | analytics.ts |
| `notice_subscriptions` | `noticeSubscriptions` | None |
| `user_archetypes` | `userArchetypes` | userArchetypes.ts |
| `user_archetype_journey_mappings` | `userArchetypeJourneyMappings` | None |


## 3. The Dark Code Registry

### 3.1 Unreachable Files (No Import Path Found)
The following files are exported but never imported by any reachable entry point (App.tsx, routers.ts, etc.).
| File Path | Exported Symbols | Status |
| :--- | :--- | :--- |
| `client/src/_core/hooks/useAuth.ts` | useAuth | **Dead Code** |
| `client/src/components/AIChatBox.tsx` | Message, AIChatBoxProps, AIChatBox | **Dead Code** |
| `client/src/components/Business360IntelligencePanel.tsx` | function, Business360IntelligencePanel | **Dead Code** |
| `client/src/components/DashboardLayout.tsx` | function, DashboardLayout | **Dead Code** |
| `client/src/components/DashboardLayoutSkeleton.tsx` | DashboardLayoutSkeleton | **Dead Code** |
| `client/src/components/EmergencyEngine.tsx` | EmergencyEngineProps, EmergencyEngine | **Dead Code** |
| `client/src/components/JourneyOrchestrator.tsx` | JourneyOrchestrator | **Dead Code** |
| `client/src/components/ManusDialog.tsx` | ManusDialog | **Dead Code** |
| `client/src/components/Map.tsx` | MapView | **Dead Code** |
| `client/src/components/OpsEntityPanel.tsx` | OpsEntityPanel | **Dead Code** |
| `client/src/components/OpsStatusBadge.tsx` | OpsStatusBadge, OpsStatusDot | **Dead Code** |
| `client/src/components/TrustGovernanceDashboard.tsx` | TrustGovernanceDashboard, TrustGovernanceDashboard | **Dead Code** |
| `client/src/components/UDREResultRenderer.tsx` | UDREQueryResultItem, function, UDREResultRenderer | **Dead Code** |
| `client/src/components/UnifiedJourneyCard.tsx` | UnifiedJourneyCardProps, function, UnifiedJourneyCard | **Dead Code** |
| `client/src/components/UnifiedKnowledgeCard.tsx` | UnifiedKnowledgeCardProps, function, UnifiedKnowledgeCard | **Dead Code** |
| `client/src/components/UnifiedOrgCard.tsx` | UnifiedOrgCardProps, function, UnifiedOrgCard | **Dead Code** |
| `client/src/components/UnifiedServiceCard.tsx` | UnifiedServiceCardProps, function, UnifiedServiceCard | **Dead Code** |
| `client/src/components/ui/alert-dialog.tsx` | AlertDialog, AlertDialogPortal, AlertDialogOverlay, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel | **Dead Code** |
| `client/src/components/ui/aspect-ratio.tsx` | AspectRatio | **Dead Code** |
| `client/src/components/ui/breadcrumb.tsx` | Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis | **Dead Code** |
| `client/src/components/ui/button-group.tsx` | ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants | **Dead Code** |
| `client/src/components/ui/calendar.tsx` | Calendar, CalendarDayButton | **Dead Code** |
| `client/src/components/ui/carousel.tsx` | type CarouselApi, Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext | **Dead Code** |
| `client/src/components/ui/chart.tsx` | ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, ChartStyle | **Dead Code** |
| `client/src/components/ui/collapsible.tsx` | Collapsible, CollapsibleTrigger, CollapsibleContent | **Dead Code** |
| `client/src/components/ui/command.tsx` | Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut, CommandSeparator | **Dead Code** |
| `client/src/components/ui/context-menu.tsx` | ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuCheckboxItem, ContextMenuRadioItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut, ContextMenuGroup, ContextMenuPortal, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuRadioGroup | **Dead Code** |
| `client/src/components/ui/drawer.tsx` | Drawer, DrawerPortal, DrawerOverlay, DrawerTrigger, DrawerClose, DrawerContent, DrawerHeader, DrawerFooter, DrawerTitle, DrawerDescription | **Dead Code** |
| `client/src/components/ui/empty.tsx` | Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia | **Dead Code** |
| `client/src/components/ui/field.tsx` | Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSeparator, FieldSet, FieldContent, FieldTitle | **Dead Code** |
| `client/src/components/ui/form.tsx` | useFormField, Form, FormItem, FormLabel, FormControl, FormDescription, FormMessage, FormField | **Dead Code** |
| `client/src/components/ui/hover-card.tsx` | HoverCard, HoverCardTrigger, HoverCardContent | **Dead Code** |
| `client/src/components/ui/input-group.tsx` | InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupInput, InputGroupTextarea | **Dead Code** |
| `client/src/components/ui/input-otp.tsx` | InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator | **Dead Code** |
| `client/src/components/ui/item.tsx` | Item, ItemMedia, ItemContent, ItemActions, ItemGroup, ItemSeparator, ItemTitle, ItemDescription, ItemHeader, ItemFooter | **Dead Code** |
| `client/src/components/ui/kbd.tsx` | Kbd, KbdGroup | **Dead Code** |
| `client/src/components/ui/menubar.tsx` | Menubar, MenubarPortal, MenubarMenu, MenubarTrigger, MenubarContent, MenubarGroup, MenubarSeparator, MenubarLabel, MenubarItem, MenubarShortcut, MenubarCheckboxItem, MenubarRadioGroup, MenubarRadioItem, MenubarSub, MenubarSubTrigger, MenubarSubContent | **Dead Code** |
| `client/src/components/ui/navigation-menu.tsx` | NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuContent, NavigationMenuTrigger, NavigationMenuLink, NavigationMenuIndicator, NavigationMenuViewport, navigationMenuTriggerStyle | **Dead Code** |
| `client/src/components/ui/pagination.tsx` | Pagination, PaginationContent, PaginationLink, PaginationItem, PaginationPrevious, PaginationNext, PaginationEllipsis | **Dead Code** |
| `client/src/components/ui/popover.tsx` | Popover, PopoverTrigger, PopoverContent, PopoverAnchor | **Dead Code** |
| `client/src/components/ui/resizable.tsx` | ResizablePanelGroup, ResizablePanel, ResizableHandle | **Dead Code** |
| `client/src/components/ui/sidebar.tsx` | Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInput, SidebarInset, SidebarMenu, SidebarMenuAction, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider, SidebarRail, SidebarSeparator, SidebarTrigger, useSidebar | **Dead Code** |
| `client/src/components/ui/slider.tsx` | Slider | **Dead Code** |
| `client/src/components/ui/spinner.tsx` | Spinner | **Dead Code** |
| `client/src/components/ui/toggle-group.tsx` | ToggleGroup, ToggleGroupItem | **Dead Code** |
| `client/src/components/ui/toggle.tsx` | Toggle, toggleVariants | **Dead Code** |
| `client/src/hooks/useComposition.ts` | UseCompositionReturn, UseCompositionOptions, useComposition | **Dead Code** |
| `client/src/hooks/useHumanNavigationContract.ts` | useHumanNavigationContract | **Dead Code** |
| `client/src/hooks/useHumanNavigationDisclosureTelemetry.ts` | useHumanNavigationDisclosureTelemetry | **Dead Code** |
| `client/src/hooks/useMobile.tsx` | useIsMobile | **Dead Code** |
| `client/src/hooks/usePersistFn.ts` | usePersistFn | **Dead Code** |
| `client/src/hooks/useVoiceNavigation.ts` | useVoiceNavigation | **Dead Code** |
| `client/src/lib/categoryFilterMetadata.ts` | CategoryFilterOption, CategoryFilterConfig, CategoryFilterDefinition, CATEGORY_FILTER_REGISTRY, getCategoryFilterDefinition | **Dead Code** |
| `client/src/lib/ecosystemIntelligence.ts` | EcosystemSubcategory, DomainFilterField, EcosystemDefinition, ECOSYSTEMS, normalizeEcosystemKey, getEcosystem, buildEcosystemBreadcrumbs | **Dead Code** |
| `client/src/lib/i18n.ts` | SupportedLocale, SUPPORTED_LOCALES, getStoredLocale, setStoredLocale, translate, translateEntity, useI18n | **Dead Code** |
| `client/src/pages/ComponentShowcase.tsx` | function, ComponentsShowcase | **Dead Code** |
| `client/src/pages/TrustGovernanceDashboardPage.tsx` | TrustGovernanceDashboardPage, TrustGovernanceDashboardPage | **Dead Code** |
| `drizzle.config.ts` | defineConfig | **Dead Code** |
| `scripts/seed-taxonomy-pg.ts` | EMERGENCY_TAXONOMY | **Dead Code** |
| `server/_core/context.ts` | TrpcContext | **Dead Code** |
| `server/_core/dataApi.ts` | DataApiCallOptions | **Dead Code** |
| `server/_core/heartbeat.ts` | HeartbeatJob, HeartbeatJobUpdate, HeartbeatJobInfo | **Dead Code** |
| `server/_core/imageGeneration.ts` | GenerateImageOptions, GenerateImageResponse | **Dead Code** |
| `server/_core/map.ts` | TravelMode, MapType, SpeedUnit, LatLng, DirectionsResult, DistanceMatrixResult, GeocodingResult, PlacesSearchResult, PlaceDetailsResult, ElevationResult, TimeZoneResult, RoadsResult | **Dead Code** |
| `server/_core/oauth.ts` | registerOAuthRoutes | **Dead Code** |
| `server/_core/sdk.ts` | SessionPayload, AuthenticatedUser, sdk | **Dead Code** |
| `server/_core/storageProxy.ts` | registerStorageProxy | **Dead Code** |
| `server/_core/types/cookie.d.ts` | parse | **Dead Code** |
| `server/_core/types/manusTypes.ts` | AuthorizeRequest, AuthorizeResponse, ExchangeTokenRequest, ExchangeTokenResponse, GetUserInfoRequest, GetUserInfoResponse, CanAccessRequest, CanAccessResponse, GetUserInfoWithJwtRequest, GetUserInfoWithJwtResponse | **Dead Code** |
| `server/_core/vite.ts` | serveStatic | **Dead Code** |
| `server/_core/voiceTranscription.ts` | TranscribeOptions, WhisperSegment, WhisperResponse, TranscriptionResponse, TranscriptionError, voiceRouter | **Dead Code** |
| `server/seeds/constitution.ts` | CONSTITUTIONAL_LAWS, CONSTITUTIONAL_KNOWLEDGE_ARTICLES, CONSTITUTIONAL_GRAPH_NODES | **Dead Code** |
| `shared/_core/errors.ts` | HttpError, BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError | **Dead Code** |
| `shared/ckm.ts` | CKMBase, CKMJurisdiction, OrgType, CKMOrganisation, CKMAddress, CKMCoordinates, CKMOpeningHours, CKMAccessibility, CKMOperationalInsights, LocationType, CKMLocation, ContactType, ResponseStatus, CKMContact, LawType, LawStatus, CKMLaw, CKMRequiredDocument, CKMForm, CKMFee, EligibilityField, EligibilityOperator, CKMEligibilityRule, WorkflowStatus, CKMWorkflowStep, CKMWorkflow, ServiceType, ServiceAvailability, CKMService, LifeEventUrgency, CKMLifeEvent, EmergencySeverity, CKMEmergency, OpportunityType, CKMOpportunity, CKMKnowledgeArticle, NotificationType, DeliveryChannel, CKMNotification, CaseStatus, CKMCase, CKMOfflinePack, RecommendedAction, CKMAIRecommendation, CKMEntity, CKMEntityType, CKM_ENTITY_TYPES | **Dead Code** |
| `shared/ops.ts` | OpsInsightMetadata, OpsVerificationLevel, OpsStatisticalReliability, OpsEntityStatus, OPS_STATUS_LABELS, OPS_STATUS_COLORS, OpsEntityObservability, OpsPeakPeriod, OpsDisruption, OpsAdvisory, OpsAlternativeLocation, OpsSignalSource, OpsSignalSeverity, OpsSignal, OpsEvidence, OpsLocation, OpsEntityRef, OpsServicePerformance, OpsCitizenOutcome, OUTCOME_SENTIMENT, OpsChangeType, OpsRecommendationType, OpsRecommendation, OpsAlternativeRecommendation, OpsAnalyticsAudience, OpsAnalyticsSnapshot, OpsAILearningType, OpsAILearningEvent, OpsEnrichedEntity, createEnrichedEntity | **Dead Code** |
| `shared/pcp.ts` | PCPRolloutMode, PCPFeatureFlag, PCPFlagEvaluationContext, PCPFlagEvaluationResult, PCPConfigScope, PCPConfigValueType, PCPConfig, PCPResolvedConfig, PCPAnnouncementType, PCPAnnouncement, PCPExperimentStatus, PCPExperimentType, PCPExperiment, PCPExperimentVariant, PCPCapability, PCPKillSwitch, PCPRuntimeBundle | **Dead Code** |
| `shared/udre.ts` | UDREDecisionCategory, UDREDecisionStatus, UDREVerificationStatus, UDRERuleDecisionType, UDREConditionOperator, UDRELogicalOperator, UDREValueType, UDREActionType, UDREInputType, UDREInputDataType, UDREEmergencyType, UDREJourneyStepType, UDREAIInteractionType, UDREConflictType, UDREExecutionContext, UDREConditionResult, UDRERuleResult, UDREActionResult, UDREDecisionOutput, AlternativePath, UDREJourneyPlan, UDREJourneyStep, UDREEmergencyRoute, EmergencyContact, EscalationStep, UDRERuleTest, UDRERuleTestResult, UDREConflict, UDREAIRequest, UDREAIResponse, UDRE_EMERGENCY_CONTACTS_KE, UDRE_ACTION_LABELS | **Dead Code** |
| `vite.config.ts` | defineConfig | **Dead Code** |
| `vitest.config.ts` | defineConfig | **Dead Code** |


## 4. Symbol Passport (Core API Routers)

| File | Symbol | Type | Usage Count | Status |
| :--- | :--- | :--- | :--- | :--- |
| `server/routers.ts` | `appRouter` | const | 16 | Active |
| `server/routers.ts` | `AppRouter` | type | 0 | Active |
| `server/routers/accessibility.ts` | `accessibilityRouter` | const | 1 | Active |
| `server/routers/acp.ts` | `acpRouter` | const | 1 | Active |
| `server/routers/admin.ts` | `STALENESS` | const | 0 | Active |
| `server/routers/admin.ts` | `StalenessLabel` | type | 0 | Active |
| `server/routers/admin.ts` | `getStaleness` | function | 1 | Active |
| `server/routers/admin.ts` | `getDaysSince` | function | 1 | Active |
| `server/routers/admin.ts` | `adminRouter` | const | 2 | Active |
| `server/routers/analytics.ts` | `analyticsRouter` | const | 1 | Active |
| `server/routers/businesses.ts` | `businessesRouter` | const | 1 | Active |
| `server/routers/cipe.ts` | `cipeRouter` | const | 1 | Active |
| `server/routers/citizen.ts` | `citizenRouter` | const | 1 | Active |
| `server/routers/ckm.ts` | `ckmRouter` | const | 1 | Active |
| `server/routers/clcf.ts` | `clcfRouter` | const | 1 | Active |
| `server/routers/emergency.ts` | `emergencyRouter` | const | 1 | Active |
| `server/routers/feedback.ts` | `feedbackRouter` | const | 1 | Active |
| `server/routers/founder.ts` | `founderRouter` | const | 1 | Active |
| `server/routers/governance.ts` | `governanceRouter` | const | 1 | Active |
| `server/routers/guidanceModel.ts` | `guidanceModelRouter` | const | 1 | Active |
| `server/routers/household.ts` | `householdRouter` | const | 1 | Active |
| `server/routers/humanIntent.ts` | `humanIntentRouter` | const | 1 | Active |
| `server/routers/institutions.ts` | `institutionsRouter` | const | 1 | Active |
| `server/routers/interactionCapabilities.ts` | `interactionCapabilitiesRouter` | const | 1 | Active |
| `server/routers/journey.ts` | `journeyRouter` | const | 2 | Active |
| `server/routers/journeyArchitecture.ts` | `journeyArchitectureRouter` | const | 1 | Active |
| `server/routers/navigationEngine.ts` | `navigationEngineRouter` | const | 1 | Active |
| `server/routers/notices.ts` | `noticesRouter` | const | 1 | Active |
| `server/routers/notifications.ts` | `NotificationItem` | interface | 0 | Active |
| `server/routers/notifications.ts` | `BusinessAnnouncementDetail` | interface | 0 | Active |
| `server/routers/notifications.ts` | `notificationsRouter` | const | 1 | Active |
| `server/routers/offline.ts` | `offlineRouter` | const | 1 | Active |
| `server/routers/opportunity.ts` | `opportunityRouter` | const | 1 | Active |
| `server/routers/ops.ts` | `opsRouter` | const | 1 | Active |
| `server/routers/participation.ts` | `participationRouter` | const | 1 | Active |
| `server/routers/partners.ts` | `partnersRouter` | const | 1 | Active |
| `server/routers/pcp.ts` | `pcpRouter` | const | 1 | Active |
| `server/routers/pel.ts` | `pelRouter` | const | 1 | Active |
| `server/routers/personalWorkspace.ts` | `personalWorkspaceRouter` | const | 1 | Active |
| `server/routers/polls.ts` | `IntelligentPoll` | interface | 0 | Active |
| `server/routers/polls.ts` | `pollsRouter` | const | 1 | Active |
| `server/routers/profile.ts` | `profileRouter` | const | 1 | Active |
| `server/routers/psa.ts` | `psaRouter` | const | 1 | Active |
| `server/routers/resources.ts` | `resourcesRouter` | const | 1 | Active |
| `server/routers/searchExperience.ts` | `searchExperienceRouter` | const | 1 | Active |
| `server/routers/situation.ts` | `situationRouter` | const | 1 | Active |
| `server/routers/support.ts` | `supportRouter` | const | 1 | Active |
| `server/routers/taxonomy.ts` | `taxonomyRouter` | const | 1 | Active |
| `server/routers/udre.ts` | `udreRouter` | const | 1 | Active |
| `server/routers/upr.ts` | `uprRouter` | const | 1 | Active |
| `server/routers/userArchetypes.ts` | `userArchetypesRouter` | const | 1 | Active |


## 5. Migration Audit

Total of 90+ migrations detected. The following are the most recent canonical migrations:
- `supabase/migrations/0037_signature_notarization.sql`
- `supabase/migrations/0038_non_repudiation_schema.sql`
- `supabase/migrations/0039_open_data_schema.sql`
- `supabase/migrations/0040_legacy_coexistence_schema.sql`
- `supabase/migrations/0041_constitutional_amendment_schema.sql`
- `supabase/migrations/0042_deferred_fk_completion.sql`
- `supabase/migrations/0042_security_architecture.sql`
- `supabase/migrations/0043_schema_validation.sql`
- `supabase/migrations/0051_citizen_navigation.sql`
- `supabase/migrations/0052_entity_comparisons.sql`