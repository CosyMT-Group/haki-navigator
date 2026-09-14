import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { journeyRouter } from "./routers/journey";
import { businessFormationRouter } from "./routers/businessFormation";
import { situationRouter } from "./routers/situation";
import { profileRouter } from "./routers/profile";
import { householdRouter } from "./routers/household";
import { opportunityRouter } from "./routers/opportunity";
import { businessEventsRouter } from "./routers/businessEvents";
import { feedbackRouter } from "./routers/feedback";
import { emergencyRouter } from "./routers/emergency";
import { capabilitiesRouter } from "./routers/capabilities";
import { adminRouter } from "./routers/admin";
import { taxonomyRouter } from "./routers/taxonomy";
import { ckmRouter } from "./routers/ckm";
import { offlineRouter } from "./routers/offline";
import { governanceRouter } from "./routers/governance";
import { opsRouter } from "./routers/ops";
import { oicRouter } from "./routers/oic";
import { localAuthProcedures } from "./routers/localAuth";
import { sanitizeUserOrNull } from "./_core/password";
import { udreRouter } from "./routers/udre";
import { pcpRouter } from "./routers/pcp";
import { founderRouter } from "./routers/founder";
import { advertisementsRouter } from "./routers/advertisements";
import { noticesRouter } from "./routers/notices";
import { participationRouter } from "./routers/participation";
import { partnersRouter } from "./routers/partners";
import { resourcesRouter } from "./routers/resources";
import { supportRouter } from "./routers/support";
import { institutionsRouter } from "./routers/institutions";
import { businessesRouter } from "./routers/businesses";
import { organizationsRouter } from "./routers/organizations";
import { accessibilityRouter } from "./routers/accessibility";
import { humanIntentRouter } from "./routers/humanIntent";
import { pelRouter } from "./routers/pel";
import { clcfRouter } from "./routers/clcf";
import { acpRouter } from "./routers/acp";
import { uprRouter } from "./routers/upr";
import { psaRouter } from "./routers/psa";
import { citizenRouter } from "./routers/citizen";
import { cipeRouter } from "./routers/cipe";
import { pollsRouter } from "./routers/polls";
import { surveysRouter } from "./routers/surveys";
import { petitionsRouter } from "./routers/petitions";
import { hearingsRouter } from "./routers/hearings";
import { engagementIndexRouter } from "./routers/engagementIndex";
import { notificationsRouter } from "./routers/notifications";
import { runtimeRouter } from "./routers/runtime";

import { navigationEngineRouter } from "./routers/navigationEngine";
import { userArchetypesRouter } from "./routers/userArchetypes";
import { searchExperienceRouter } from "./routers/searchExperience";
import { journeyArchitectureRouter } from "./routers/journeyArchitecture";
import { interactionCapabilitiesRouter } from "./routers/interactionCapabilities";
import { personalWorkspaceRouter } from "./routers/personalWorkspace";
import { guidanceModelRouter } from "./routers/guidanceModel";
import { analyticsRouter } from "./routers/analytics";
import { phase5IntelligenceRouter } from "./routers/phase5Intelligence";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => sanitizeUserOrNull(opts.ctx.user)),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    ...localAuthProcedures,
  }),
  navigationEngine: navigationEngineRouter,
  userArchetypes: userArchetypesRouter,
  searchExperience: searchExperienceRouter,
  journeyArchitecture: journeyArchitectureRouter,
  interactionCapabilities: interactionCapabilitiesRouter,
  personalWorkspace: personalWorkspaceRouter,
  guidanceModel: guidanceModelRouter,
  analytics: analyticsRouter,
  phase5Intelligence: phase5IntelligenceRouter,
  notifications: notificationsRouter,
  runtime: runtimeRouter,
  journey: journeyRouter,
  businessFormation: businessFormationRouter,
  situation: situationRouter,
  profile: profileRouter,
  household: householdRouter,
  opportunity: opportunityRouter,
  businessEvents: businessEventsRouter,
  feedback: feedbackRouter,
  emergency: emergencyRouter,
  capabilities: capabilitiesRouter,
  admin: adminRouter,
  taxonomy: taxonomyRouter,
  ckm: ckmRouter,
  offline: offlineRouter,
  governance: governanceRouter,
  ops: opsRouter,
  oic: oicRouter,
  udre: udreRouter,
  pcp: pcpRouter,
  founder: founderRouter,
  advertisements: advertisementsRouter,
  notices: noticesRouter,
  participation: participationRouter,
  cipe: cipeRouter,
  polls: pollsRouter,
  surveys: surveysRouter,
  petitions: petitionsRouter,
  hearings: hearingsRouter,
  engagementIndex: engagementIndexRouter,
  partners: partnersRouter,
  resources: resourcesRouter,
  support: supportRouter,
  institutions: institutionsRouter,
  businesses: businessesRouter,
  organizations: organizationsRouter,
  accessibility: accessibilityRouter,
  humanIntent: humanIntentRouter,
  pel: pelRouter,
  clcf: clcfRouter,
  acp: acpRouter,
  upr: uprRouter,
  psa: psaRouter,
  citizen: citizenRouter,
});

export type AppRouter = typeof appRouter;
