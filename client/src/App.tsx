import { lazy, Suspense, useEffect, useRef } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Redirect, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AppLayout from "./components/AppLayout";
import { WorkspaceNewsNavigationFeedback } from "./components/WorkspaceNewsNavigationFeedback";
import { ThemeProvider } from "./contexts/ThemeContext";
import { UserPlatformProvider } from "./contexts/UserPlatformContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import Home from "./pages/Home";
// Only Home (the "/" landing route) and NotFound (the universal fallback,
// imported above) ship eagerly. Every other route -- including the ones
// below that used to be statically imported -- is lazy-loaded: several of
// them (CipeHub, PollsHub, NoticeInbox, Phase5IntelligenceDashboard) pull in
// recharts and xlsx (~2MB combined, unminified), which meant every citizen
// landing on "/" was downloading those bundles before the homepage could
// even paint. Splitting them out shrinks the initial bundle to just what the
// homepage actually needs.
const Navigate = lazy(() => import("./pages/Navigate"));
const BrowseExplorer = lazy(() => import("./pages/BrowseExplorer"));
const JourneyView = lazy(() => import("./pages/JourneyView"));
const JourneyTemplatePreview = lazy(() => import("./pages/JourneyTemplatePreview"));
const StartABusiness = lazy(() => import("./pages/StartABusiness"));
const ChooseBusinessEntity = lazy(() => import("./pages/ChooseBusinessEntity"));
const BusinessEntityRoute = lazy(() => import("./pages/BusinessEntityRoute"));
const Opportunities = lazy(() => import("./pages/Opportunities"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Household = lazy(() => import("./pages/Household"));
const MyJourneys = lazy(() => import("./pages/MyJourneys"));
const Workspace = lazy(() => import("./pages/Workspace"));
const SavedSearches = lazy(() => import("./pages/SavedSearches"));
const ResumeJourney = lazy(() => import("./pages/ResumeJourney"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const Emergency = lazy(() => import("./pages/Emergency"));
const MyEmergencyReports = lazy(() => import("./pages/MyEmergencyReports"));
const KnowledgeBase = lazy(() => import("./pages/KnowledgeBase"));
const WorkflowDetail = lazy(() => import("./pages/WorkflowDetail"));
const OrganisationDetail = lazy(() => import("./pages/OrganisationDetail"));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const GovernmentServices = lazy(() => import("./pages/GovernmentServices"));
const UniversalSearch = lazy(() => import("./pages/UniversalSearch"));
const AdminCKM = lazy(() => import("./pages/AdminCKM"));
const OfflinePacks = lazy(() => import("./pages/OfflinePacks"));
const AdminGovernance = lazy(() => import("./pages/AdminGovernance"));
const AdminArchitectureAudit = lazy(() => import("./pages/AdminArchitectureAudit"));
const AdminOps = lazy(() => import("./pages/AdminOps"));
const AdminUDRE = lazy(() => import("./pages/AdminUDRE"));
const AdminControlPlane = lazy(() => import("./pages/AdminControlPlane"));
const IdentityDomain = lazy(() => import("./pages/IdentityDomain"));
const OrganisationTrustProfilePage = lazy(() => import("./pages/OrganisationTrustProfilePage"));
const TrustIntelligenceDashboardPage = lazy(() => import("./pages/TrustIntelligenceDashboardPage"));
const SectorAnalyticsDashboard = lazy(() => import("./pages/SectorAnalyticsDashboard"));
const Phase5IntelligenceDashboard = lazy(() =>
  import("./pages/Phase5IntelligenceDashboard").then((m) => ({ default: m.Phase5IntelligenceDashboard }))
);
const OrchestratorPage = lazy(() => import("./pages/OrchestratorPage"));
const ContextIntakePage = lazy(() => import("./pages/ContextIntakePage"));
const FounderRoadmap = lazy(() => import("./pages/FounderRoadmap"));
const AdminFounderRoadmap = lazy(() => import("./pages/AdminFounderRoadmap"));
const NoticeInbox = lazy(() => import("./pages/NoticeInbox"));
const NoticeDetail = lazy(() => import("./pages/NoticeDetail"));
const AdminNotices = lazy(() => import("./pages/AdminNotices"));
const AdminEmergency = lazy(() => import("./pages/AdminEmergency"));

const PollsHub = lazy(() => import("./pages/PollsHub"));
const PartnerDirectory = lazy(() => import("./pages/PartnerDirectory"));
const PartnerDetail = lazy(() => import("./pages/PartnerDetail"));
const ResourceHub = lazy(() => import("./pages/ResourceHub"));
const ResourceDetail = lazy(() => import("./pages/ResourceDetail"));
const SupportCenter = lazy(() => import("./pages/SupportCenter"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const TicketDetail = lazy(() => import("./pages/TicketDetail"));
const InstitutionDashboard = lazy(() => import("./pages/InstitutionDashboard"));
const AdminInstitutions = lazy(() => import("./pages/AdminInstitutions"));
const AdminBusinesses = lazy(() => import("./pages/AdminBusinesses"));
const BusinessDashboard = lazy(() => import("./pages/BusinessDashboard"));
const RegisterOrganization = lazy(() => import("./pages/RegisterOrganization"));
const EditOrganization = lazy(() => import("./pages/EditOrganization"));
import { RequireAdmin } from "@/components/RequireAdmin";
const InstitutionDirectory = lazy(() => import("./pages/InstitutionDirectory"));
const InstitutionProfile = lazy(() => import("./pages/InstitutionProfile"));
const ExecutiveCommandCenterPage = lazy(() => import("./pages/oic/ExecutiveCommandCenterPage"));
const MarketCustomerIntelligencePage = lazy(() => import("./pages/oic/MarketCustomerIntelligencePage"));
const OperationsServiceIntelligencePage = lazy(() => import("./pages/oic/OperationsServiceIntelligencePage"));
const GrowthCompetitionOpportunityPage = lazy(() => import("./pages/oic/GrowthCompetitionOpportunityPage"));
const RiskTrustOrganizationalHealthPage = lazy(() => import("./pages/oic/RiskTrustOrganizationalHealthPage"));
const DecisionFutureIntelligencePage = lazy(() => import("./pages/oic/DecisionFutureIntelligencePage"));
const IntelligenceExplorerPage = lazy(() => import("./pages/oic/IntelligenceExplorerPage"));
const BusinessDirectory = lazy(() => import("./pages/BusinessDirectory"));
const BusinessDirectoryExplore = lazy(() => import("./pages/BusinessDirectoryExplore"));
const BusinessDirectorySearch = lazy(() => import("./pages/BusinessDirectorySearch"));
const BusinessProfile = lazy(() => import("./pages/BusinessProfile"));
const AccessibilityHub = lazy(() => import("./pages/AccessibilityHub"));
const AdminOfficialConsultations = lazy(() => import("./pages/AdminOfficialConsultations"));
const HumanIntentExplorer = lazy(() => import("./pages/HumanIntentExplorer"));
const UserArchetypeDirectory = lazy(() => import("./pages/UserArchetypeDirectory"));
const InteractionCapabilityMatrix = lazy(() => import("./pages/InteractionCapabilityMatrix"));
const JourneyArchitectureMatrix = lazy(() => import("./pages/JourneyArchitectureMatrix"));
const NavigationEngineContract = lazy(() => import("./pages/NavigationEngineContract"));
const SearchExperienceMatrix = lazy(() => import("./pages/SearchExperienceMatrix"));
const PersonalWorkspaceContract = lazy(() => import("./pages/PersonalWorkspaceContract"));
const GuidanceModelMatrix = lazy(() => import("./pages/GuidanceModelMatrix"));
const AdminAccessibility = lazy(() => import("./pages/AdminAccessibility"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const AdminFeedback = lazy(() => import("./pages/AdminFeedback"));
const AdminAdvertisements = lazy(() => import("./pages/AdminAdvertisements"));
const AdminAdvertisementReview = lazy(() => import("./pages/AdminAdvertisementReview"));
const AdminEvents = lazy(() => import("./pages/AdminEvents"));
const PulseInbox = lazy(() => import("./pages/PulseInbox"));
const PulseDetail = lazy(() => import("./pages/PulseDetail"));
const VideoPreview = lazy(() => import("./pages/VideoPreview"));
const CipeHub = lazy(() => import("./pages/CipeHub"));
const CipeConsultationDetail = lazy(() => import("./pages/CipeConsultationDetail"));
const PreventiveGuidance = lazy(() => import("./pages/PreventiveGuidance"));

// These 7 admin pages have always rendered their own operator-facing chrome
// with no AppLayout at all (not even hideHeader -- fully separate). Every
// other admin route wrapped itself in the citizen AppLayout and keeps doing
// so now that AppLayout is hoisted (see isChromelessAdminRoute below).
const CHROMELESS_ADMIN_ROUTES = new Set([
  "/admin",
  "/admin/ckm",
  "/admin/governance",
  "/admin/architecture-audit",
  "/admin/ops",
  "/admin/udre",
  "/admin/pcp",
]);

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/preventive" component={PreventiveGuidance} />
      <Route path="/navigate" component={Navigate} />
      <Route path="/browse/:slug" component={BrowseExplorer} />
      <Route path="/browse" component={BrowseExplorer} />
      <Route path="/intents/:slug" component={HumanIntentExplorer} />
      <Route path="/intents" component={HumanIntentExplorer} />
      <Route path="/ask-haki">
        {() => <Redirect to="/intents" />}
      </Route>
      {/* The next 6 are internal "Volume I" architecture self-audit/coverage-
          matrix pages (own header copy: "Volume I · Chapter N"), not citizen
          features -- flagged in the 2026-08-27 frontend blueprint audit as
          publicly reachable with no gate. Their footer links were removed
          then; gating the routes themselves closes the direct-URL gap using
          the same RequireAdmin pattern already applied to the 13 Admin*
          pages. Underlying tRPC procedures stay publicProcedure (read-only,
          static coverage data, no PII) -- this closes public discovery/nav
          exposure, which was the actual finding, not an API security gap.
          /archetypes (Chapter 4, UserArchetypeDirectory) is deliberately
          EXCLUDED from this gate -- unlike the other 6, it's also real,
          load-bearing public content: AccessibilityHub.tsx links it directly
          to citizens as "an existing public reference for the navigation
          needs, capabilities, and accessibility considerations Haki
          Navigator is designed to support... does not classify or label
          you." Gating it would break that real accessibility entry point,
          not just hide an internal doc. */}
      <Route path="/archetypes/:slug" component={UserArchetypeDirectory} />
      <Route path="/archetypes" component={UserArchetypeDirectory} />
      <Route path="/interaction-capabilities">{() => <RequireAdmin><InteractionCapabilityMatrix /></RequireAdmin>}</Route>
      <Route path="/journey-architecture">{() => <RequireAdmin><JourneyArchitectureMatrix /></RequireAdmin>}</Route>
      <Route path="/navigation-engine">{() => <RequireAdmin><NavigationEngineContract /></RequireAdmin>}</Route>
      <Route path="/search-experience">{() => <RequireAdmin><SearchExperienceMatrix /></RequireAdmin>}</Route>
      <Route path="/personal-workspace">{() => <RequireAdmin><PersonalWorkspaceContract /></RequireAdmin>}</Route>
      <Route path="/guidance-model">{() => <RequireAdmin><GuidanceModelMatrix /></RequireAdmin>}</Route>
      {/* Business Formation Reference Journey */}
      <Route path="/start-a-business" component={StartABusiness} />
      <Route path="/start-a-business/choose" component={ChooseBusinessEntity} />
      <Route path="/start-a-business/route/:key" component={BusinessEntityRoute} />
      {/* Active journey (by DB id) */}
      <Route path="/journey/:id" component={JourneyView} />
      {/* Template preview (public, no auth required) - supports numeric ID or slug */}
      <Route path="/journey/template/:id" component={JourneyTemplatePreview} />
      <Route path="/journey/template/slug/:slug" component={JourneyTemplatePreview} />
      {/* Resume by code */}
      <Route path="/resume" component={ResumeJourney} />
      <Route path="/resume/:code" component={ResumeJourney} />
      <Route path="/opportunities" component={Opportunities} />
      {/* /journeys and /my-journeys both work */}
      <Route path="/journeys">
        {() => <Redirect to="/my-journeys" />}
      </Route>
      <Route path="/my-journeys" component={MyJourneys} />
      <Route path="/workspace" component={Workspace} />
      <Route path="/saved" component={SavedSearches} />
      <Route path="/dashboard">
        {() => <Redirect to="/workspace" />}
      </Route>
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Settings} />
      <Route path="/household" component={Household} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/emergency" component={Emergency} />
      <Route path="/emergency/reports" component={MyEmergencyReports} />
      <Route path="/knowledge" component={KnowledgeBase} />
      <Route path="/knowledge/identity" component={IdentityDomain} />
      <Route path="/knowledge/workflows/:slug" component={WorkflowDetail} />
      <Route path="/knowledge/organisations/:slug" component={OrganisationDetail} />
      <Route path="/knowledge/services/:slug" component={ServiceDetail} />
      <Route path="/government-services" component={GovernmentServices} />
      <Route path="/trust/organisations/:slug/dashboard" component={TrustIntelligenceDashboardPage} />
      <Route path="/directory/analytics" component={SectorAnalyticsDashboard} />
      <Route path="/phase5/intelligence" component={Phase5IntelligenceDashboard} />
      <Route path="/trust/organisations/:slug" component={OrganisationTrustProfilePage} />
      {/* FI-02: Citizen Journey Orchestrator — UDRE-driven workflow guidance */}
      <Route path="/orchestrate/:workflowSlug" component={OrchestratorPage} />
      {/* FI-03: Citizen Context Intake — collects persona/county/documents before orchestrating */}
      <Route path="/intake/:workflowSlug" component={ContextIntakePage} />
      {/* Phase 1: Founder Roadmap */}
      <Route path="/roadmap/building-haki-navigator" component={FounderRoadmap} />
      <Route path="/roadmap/:slug" component={FounderRoadmap} />
      <Route path="/knowledge/workflows" component={KnowledgeBase} />
      <Route path="/knowledge/organisations" component={KnowledgeBase} />
      <Route path="/knowledge/laws" component={KnowledgeBase} />
      <Route path="/knowledge/articles" component={KnowledgeBase} />
      <Route path="/knowledge/:section" component={KnowledgeBase} />
      <Route path="/search" component={UniversalSearch} />
      <Route path="/admin/ckm" component={AdminCKM} />
      <Route path="/admin/governance">{() => <RequireAdmin><AdminGovernance /></RequireAdmin>}</Route>
      <Route path="/admin/architecture-audit">{() => <RequireAdmin><AdminArchitectureAudit /></RequireAdmin>}</Route>
      <Route path="/admin/ops">{() => <RequireAdmin><AdminOps /></RequireAdmin>}</Route>
      <Route path="/admin/udre">{() => <RequireAdmin><AdminUDRE /></RequireAdmin>}</Route>
      <Route path="/admin/pcp">{() => <RequireAdmin><AdminControlPlane /></RequireAdmin>}</Route>
      <Route path="/admin/founder-roadmap" component={AdminFounderRoadmap} />
      <Route path="/notices" component={NoticeInbox} />
      <Route path="/news" component={NoticeInbox} />
      <Route path="/notices/:slug" component={NoticeDetail} />
        <Route path="/admin/notices">{() => <RequireAdmin><AdminNotices /></RequireAdmin>}</Route>
        <Route path="/admin/emergency" component={AdminEmergency} />
        <Route path="/cipe" component={CipeHub} />
        <Route path="/cipe/:slug" component={CipeConsultationDetail} />
        <Route path="/polls" component={PollsHub} />
        <Route path="/polls/:slug" component={PollsHub} />
        {/* /cipe is the one canonical route for this page (already what
            the nav dropdown, drawer, and mobile bottom nav all link to).
            /public-participation used to render CipeHub a second time
            under a different URL -- now just redirects, preserving query
            params, so a bookmarked/shared /public-participation?tab=...
            link still lands in the right place. */}
        <Route path="/public-participation">
          {() => <Redirect to={`/cipe${window.location.search}`} />}
        </Route>
        <Route path="/public-participation/memoranda">
          {() => <Redirect to="/cipe?category=Finance & Taxation" />}
        </Route>
        <Route path="/public-participation/budget-cidp">
          {() => <Redirect to="/cipe?category=Finance & Taxation" />}
        </Route>
        <Route path="/public-participation/nema-environmental">
          {() => <Redirect to="/cipe?category=Urban Planning & Transport" />}
        </Route>
        <Route path="/public-participation/regulatory-reviews">
          {() => <Redirect to="/cipe?category=Data Privacy & Technology Policy" />}
        </Route>
        <Route path="/public-participation/polls">
          {() => <Redirect to="/cipe?tab=polls" />}
        </Route>
        <Route path="/participation">
          {() => <Redirect to={`/cipe${window.location.search}`} />}
        </Route>
        <Route path="/participation/:slug">
          {(params) => <Redirect to={`/cipe/${params.slug}`} />}
        </Route>
        <Route path="/partners" component={PartnerDirectory} />
        <Route path="/partners/:slug" component={PartnerDetail} />
        <Route path="/resources" component={ResourceHub} />
        <Route path="/resources/:slug" component={ResourceDetail} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="/support" component={SupportCenter} />
        <Route path="/pricing" component={Pricing} />
        <Route path="/support/tickets/:id" component={TicketDetail} />
        <Route path="/institution/dashboard" component={InstitutionDashboard} />
        <Route path="/admin/institutions">{() => <RequireAdmin><AdminInstitutions /></RequireAdmin>}</Route>
        <Route path="/admin/businesses">{() => <RequireAdmin><AdminBusinesses /></RequireAdmin>}</Route>
        <Route path="/business/dashboard" component={BusinessDashboard} />
        <Route path="/organizations/register" component={RegisterOrganization} />
        <Route path="/organizations/edit" component={EditOrganization} />
        <Route path="/business/intelligence">
          {() => {
            const [, navigate] = useLocation();
            const search = typeof window !== "undefined" ? window.location.search : "";
            navigate(`/business/intelligence/executive-command-center${search}`, { replace: true });
            return null;
          }}
        </Route>
        {/* The exact 7 Organization Intelligence Center sections, aligned to
            the product/UX reference mock's naming and scope. */}
        <Route path="/business/intelligence/executive-command-center" component={ExecutiveCommandCenterPage} />
        <Route path="/business/intelligence/market-customer-intelligence" component={MarketCustomerIntelligencePage} />
        <Route path="/business/intelligence/operations-service-intelligence" component={OperationsServiceIntelligencePage} />
        <Route path="/business/intelligence/growth-competition-opportunity" component={GrowthCompetitionOpportunityPage} />
        <Route path="/business/intelligence/risk-trust-organizational-health" component={RiskTrustOrganizationalHealthPage} />
        <Route path="/business/intelligence/decision-future-intelligence" component={DecisionFutureIntelligencePage} />
        <Route path="/business/intelligence/intelligence-explorer" component={IntelligenceExplorerPage} />
        {/* "Organizations" now lands directly on Kenya's Organization Intelligence
            Network (/directory) -- the OrganizationsHub fan-out page is no longer
            part of that journey. Kept as a redirect, not removed, so old links/
            bookmarks still resolve. */}
        <Route path="/organizations">{() => <Redirect to="/directory" />}</Route>
        <Route path="/directory" component={BusinessDirectory} />
        <Route path="/directory/explore" component={BusinessDirectoryExplore} />
        <Route path="/directory/search" component={BusinessDirectorySearch} />
        <Route path="/institutions" component={InstitutionDirectory} />
        <Route path="/institutions/:slug" component={InstitutionProfile} />
        <Route path="/directory/:slug" component={BusinessProfile} />
        <Route path="/accessibility" component={AccessibilityHub} />
        {/* OfficialConsultationDetail.tsx retired (2026-09-06): it was a
            simpler, non-shared duplicate of CipeConsultationDetail.tsx for
            the same underlying consultations table -- both used
            trpc.participation.getPulse-equivalent data, but
            CipeConsultationDetail.tsx's "Give Feedback" tab already submits
            through the mode-agnostic, identity-deduplicated
            participation.submitResponse (stronger than
            submitOfficialResponse's plain insert) and additionally offers
            memorandum submission, discussions, and knowledge/law context
            that the retired page never had. No functionality lost. */}
        <Route path="/consultation/:slug">
          {(params) => <Redirect to={`/cipe/${params.slug}`} />}
        </Route>
        <Route path="/admin/consultations">{() => <RequireAdmin><AdminOfficialConsultations /></RequireAdmin>}</Route>
        <Route path="/admin/feedback">{() => <RequireAdmin><AdminFeedback /></RequireAdmin>}</Route>
        {/* Despite its "Admin" name/route, this is the public self-serve
            advertiser purchase flow (initiatePayment/listPlans are
            publicProcedure -- no login required to buy ad placement).
            Deliberately NOT wrapped in RequireAdmin. Real admin moderation
            (reviewing creatives, viewing payments) lives at
            /admin/advertisements/review below. */}
        <Route path="/admin/advertisements" component={AdminAdvertisements} />
        <Route path="/admin/advertisements/review">{() => <RequireAdmin><AdminAdvertisementReview /></RequireAdmin>}</Route>
        <Route path="/admin/events">{() => <RequireAdmin><AdminEvents /></RequireAdmin>}</Route>
        <Route path="/admin/accessibility">{() => <RequireAdmin><AdminAccessibility /></RequireAdmin>}</Route>
        <Route path="/admin/analytics">{() => <RequireAdmin><AdminAnalytics /></RequireAdmin>}</Route>
        <Route path="/pulse" component={PulseInbox} />
        <Route path="/pulse/:slug" component={PulseDetail} />
      <Route path="/watch/:slug" component={VideoPreview} />
      <Route path="/offline" component={OfflinePacks} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function RouteLoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
    </div>
  );
}

function ApplicationRoutes() {
  const [location] = useLocation();
  const isPopNavigation = useRef(false);

  // Track whether the *next* location change is a browser back/forward
  // (popstate) as opposed to a forward click/redirect -- popstate always
  // fires before wouter re-renders with the new location, so by the time the
  // effect below runs, the flag already reflects the navigation that just
  // happened.
  useEffect(() => {
    const onPopState = () => { isPopNavigation.current = true; };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Scroll restoration: back/forward returns you to where you were on that
  // page (e.g. back out of a detail page into the middle of a long list);
  // every other kind of navigation (clicking a link, a redirect) starts a
  // genuinely new page at the top, same as before. wouter's `location` is
  // the pathname only -- same-page anchor jumps (e.g. FounderRoadmap's
  // scrollIntoView) never change it, so they're unaffected by this. Native
  // scroll restoration is disabled so it can't fight with this effect.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const wasPop = isPopNavigation.current;
    isPopNavigation.current = false;
    if (wasPop) {
      const saved = Number(sessionStorage.getItem(`haki:scroll:${location}`) ?? 0);
      requestAnimationFrame(() => window.scrollTo(0, saved));
    } else {
      window.scrollTo(0, 0);
    }
    return () => {
      sessionStorage.setItem(`haki:scroll:${location}`, String(window.scrollY));
    };
  }, [location]);

  const isChromelessAdminRoute = CHROMELESS_ADMIN_ROUTES.has(location);

  const routeContent = (
    // Keyed on location: each navigation gets its own brief fade-in and its
    // own WorkspaceNewsNavigationFeedback lifecycle (its /workspace and
    // /news loading-skeleton logic re-arms on every visit, not just the
    // first). Nested *inside* AppLayout below so only this content area
    // remounts -- the persistent shell around it does not. See
    // AppLayout.tsx's top comment for why that persistence matters.
    <WorkspaceNewsNavigationFeedback key={location} path={location}>
      <div className="route-transition">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Router />
        </Suspense>
      </div>
    </WorkspaceNewsNavigationFeedback>
  );

  return isChromelessAdminRoute ? routeContent : <AppLayout>{routeContent}</AppLayout>;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <LanguageProvider>
          <UserPlatformProvider>
            <NotificationProvider>
              <TooltipProvider>
                <Toaster position="top-right" richColors />
                <ApplicationRoutes />
              </TooltipProvider>
            </NotificationProvider>
          </UserPlatformProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
