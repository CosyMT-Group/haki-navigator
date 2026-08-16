import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Redirect, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { WorkspaceNewsNavigationFeedback } from "./components/WorkspaceNewsNavigationFeedback";
import { ThemeProvider } from "./contexts/ThemeContext";
import { UserPlatformProvider } from "./contexts/UserPlatformContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import Home from "./pages/Home";
import Navigate from "./pages/Navigate";
import BrowseExplorer from "./pages/BrowseExplorer";
import JourneyView from "./pages/JourneyView";
import JourneyTemplatePreview from "./pages/JourneyTemplatePreview";
import Opportunities from "./pages/Opportunities";
import Profile from "./pages/Profile";
import Household from "./pages/Household";
import MyJourneys from "./pages/MyJourneys";
import Workspace from "./pages/Workspace";
import SavedSearches from "./pages/SavedSearches";
import ResumeJourney from "./pages/ResumeJourney";
import AdminDashboard from "@/pages/AdminDashboard";
import Emergency from "./pages/Emergency";
import KnowledgeBase from "./pages/KnowledgeBase";
import WorkflowDetail from "./pages/WorkflowDetail";
import OrganisationDetail from "./pages/OrganisationDetail";
import UniversalSearch from "./pages/UniversalSearch";
import AdminCKM from "./pages/AdminCKM";
import OfflinePacks from "./pages/OfflinePacks";
import AdminGovernance from "./pages/AdminGovernance";
import AdminArchitectureAudit from "./pages/AdminArchitectureAudit";
import AdminOps from "./pages/AdminOps";
import AdminUDRE from "./pages/AdminUDRE";
import AdminControlPlane from "./pages/AdminControlPlane";
import IdentityDomain from "./pages/IdentityDomain";
import OrganisationTrustProfilePage from "./pages/OrganisationTrustProfilePage";
import TrustIntelligenceDashboardPage from "./pages/TrustIntelligenceDashboardPage";
import SectorAnalyticsDashboard from "./pages/SectorAnalyticsDashboard";
import { Phase5IntelligenceDashboard } from "./pages/Phase5IntelligenceDashboard";
import OrchestratorPage from "./pages/OrchestratorPage";
import ContextIntakePage from "./pages/ContextIntakePage";
import FounderRoadmap from "./pages/FounderRoadmap";
import AdminFounderRoadmap from "./pages/AdminFounderRoadmap";
import NoticeInbox from "./pages/NoticeInbox";
import NoticeDetail from "./pages/NoticeDetail";
import AdminNotices from "./pages/AdminNotices";

import ParticipationDetail from "./pages/ParticipationDetail";
import PollsHub from "./pages/PollsHub";
import PartnerDirectory from "./pages/PartnerDirectory";
import PartnerDetail from "./pages/PartnerDetail";
import ResourceHub from "./pages/ResourceHub";
import ResourceDetail from "./pages/ResourceDetail";
import SupportCenter from "./pages/SupportCenter";
import TicketDetail from "./pages/TicketDetail";
import InstitutionDashboard from "./pages/InstitutionDashboard";
import AdminInstitutions from "./pages/AdminInstitutions";
import AdminBusinesses from "./pages/AdminBusinesses";
import BusinessDashboard from "./pages/BusinessDashboard";
import BusinessDirectory from "./pages/BusinessDirectory";
import BusinessDirectoryExplore from "./pages/BusinessDirectoryExplore";
import BusinessDirectorySearch from "./pages/BusinessDirectorySearch";
import BusinessProfile from "./pages/BusinessProfile";
import AccessibilityHub from "./pages/AccessibilityHub";
import OfficialConsultationDetail from "./pages/OfficialConsultationDetail";
import AdminOfficialConsultations from "./pages/AdminOfficialConsultations";
import HumanIntentExplorer from "./pages/HumanIntentExplorer";
import UserArchetypeDirectory from "./pages/UserArchetypeDirectory";
import InteractionCapabilityMatrix from "./pages/InteractionCapabilityMatrix";
import JourneyArchitectureMatrix from "./pages/JourneyArchitectureMatrix";
import NavigationEngineContract from "./pages/NavigationEngineContract";
import SearchExperienceMatrix from "./pages/SearchExperienceMatrix";
import PersonalWorkspaceContract from "./pages/PersonalWorkspaceContract";
import GuidanceModelMatrix from "./pages/GuidanceModelMatrix";
import AdminAccessibility from "./pages/AdminAccessibility";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminFeedback from "./pages/AdminFeedback";
import PulseInbox from "./pages/PulseInbox";
import PulseDetail from "./pages/PulseDetail";
import CipeHub from "./pages/CipeHub";
import CipeConsultationDetail from "./pages/CipeConsultationDetail";
import PreventiveGuidance from "./pages/PreventiveGuidance";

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
      <Route path="/archetypes/:slug" component={UserArchetypeDirectory} />
      <Route path="/archetypes" component={UserArchetypeDirectory} />
      <Route path="/interaction-capabilities" component={InteractionCapabilityMatrix} />
      <Route path="/journey-architecture" component={JourneyArchitectureMatrix} />
      <Route path="/navigation-engine" component={NavigationEngineContract} />
      <Route path="/search-experience" component={SearchExperienceMatrix} />
      <Route path="/personal-workspace" component={PersonalWorkspaceContract} />
      <Route path="/guidance-model" component={GuidanceModelMatrix} />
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
      <Route path="/household" component={Household} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/emergency" component={Emergency} />
      <Route path="/knowledge" component={KnowledgeBase} />
      <Route path="/knowledge/identity" component={IdentityDomain} />
      <Route path="/knowledge/workflows/:slug" component={WorkflowDetail} />
      <Route path="/knowledge/organisations/:slug" component={OrganisationDetail} />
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
      <Route path="/admin/governance" component={AdminGovernance} />
      <Route path="/admin/architecture-audit" component={AdminArchitectureAudit} />
      <Route path="/admin/ops" component={AdminOps} />
      <Route path="/admin/udre" component={AdminUDRE} />
      <Route path="/admin/pcp" component={AdminControlPlane} />
      <Route path="/admin/founder-roadmap" component={AdminFounderRoadmap} />
      <Route path="/notices" component={NoticeInbox} />
      <Route path="/news" component={NoticeInbox} />
      <Route path="/notices/:slug" component={NoticeDetail} />
        <Route path="/admin/notices" component={AdminNotices} />
        <Route path="/cipe" component={CipeHub} />
        <Route path="/cipe/:slug" component={CipeConsultationDetail} />
        <Route path="/polls" component={PollsHub} />
        <Route path="/polls/:slug" component={PollsHub} />
        <Route path="/public-participation" component={CipeHub} />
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
          {() => <Redirect to="/public-participation" />}
        </Route>
        <Route path="/participation/:slug">
          {(params) => <Redirect to={`/cipe/${params.slug}`} />}
        </Route>
        <Route path="/partners" component={PartnerDirectory} />
        <Route path="/partners/:slug" component={PartnerDetail} />
        <Route path="/resources" component={ResourceHub} />
        <Route path="/resources/:slug" component={ResourceDetail} />
        <Route path="/support" component={SupportCenter} />
        <Route path="/support/tickets/:id" component={TicketDetail} />
        <Route path="/institution/dashboard" component={InstitutionDashboard} />
        <Route path="/admin/institutions" component={AdminInstitutions} />
        <Route path="/admin/businesses" component={AdminBusinesses} />
        <Route path="/business/dashboard" component={BusinessDashboard} />
        <Route path="/directory" component={BusinessDirectory} />
        <Route path="/directory/explore" component={BusinessDirectoryExplore} />
        <Route path="/directory/search" component={BusinessDirectorySearch} />
        <Route path="/directory/:slug" component={BusinessProfile} />
        <Route path="/accessibility" component={AccessibilityHub} />
        <Route path="/consultation/:slug" component={OfficialConsultationDetail} />
        <Route path="/admin/consultations" component={AdminOfficialConsultations} />
        <Route path="/admin/feedback" component={AdminFeedback} />
        <Route path="/admin/accessibility" component={AdminAccessibility} />
        <Route path="/admin/analytics" component={AdminAnalytics} />
        <Route path="/pulse" component={PulseInbox} />
        <Route path="/pulse/:slug" component={PulseDetail} />
      <Route path="/offline" component={OfflinePacks} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ApplicationRoutes() {
  const [location] = useLocation();

  return (
    <WorkspaceNewsNavigationFeedback key={location} path={location}>
      <Router />
    </WorkspaceNewsNavigationFeedback>
  );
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
