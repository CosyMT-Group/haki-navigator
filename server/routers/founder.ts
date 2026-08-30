/**
 * Founder Roadmap Router — Phase 1
 *
 * All procedures are protected (require authenticated user).
 * Every query is scoped to the requesting user's workspace ownership.
 * A user can never read or mutate another user's workspace data.
 */
import { z } from "zod";
import { protectedProcedure, adminProcedure, publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  founderWorkspaces,
  workspaceMembers,
  roadmapStages,
  roadmapTasks,
  taskEvidence,
  stageGates,
  workspaceAuditEvents,
  users,
} from "../../drizzle/schema";
import { eq, and, asc, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Verify the requesting user owns the workspace (or is a member). Throws FORBIDDEN otherwise.
 * Exported for reuse by server/_core/storageProxy.ts, which enforces the same
 * workspace-membership rule before serving task_evidence-owned storage keys.
 */
export async function assertWorkspaceAccess(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  workspaceId: number,
  userId: number,
  requireOwner = false,
) {
  const [ws] = await db
    .select()
    .from(founderWorkspaces)
    .where(and(eq(founderWorkspaces.id, workspaceId), eq(founderWorkspaces.isArchived, false)))
    .limit(1);
  if (!ws) throw new TRPCError({ code: "NOT_FOUND", message: "Workspace not found." });
  if (ws.ownerId === userId) return ws;
  if (requireOwner) throw new TRPCError({ code: "FORBIDDEN", message: "Only the workspace owner can perform this action." });
  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1);
  if (!member) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this workspace." });
  return ws;
}

/** Emit an audit event (fire-and-forget; never throws). */
async function audit(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  workspaceId: number,
  actorId: number,
  eventType: string,
  entityType?: string,
  entityId?: number,
  metadata?: Record<string, unknown>,
) {
  try {
    await db.insert(workspaceAuditEvents).values({
      workspaceId,
      actorId,
      eventType,
      entityType: entityType ?? null,
      entityId: entityId ?? null,
      metadata: metadata ?? null,
    });
  } catch {
    // Non-blocking; audit failure must not break the main operation
  }
}

/**
 * Calculate overall progress for a workspace from its tasks.
 * Returns { totalTasks, completedTasks, inProgressTasks, notStartedTasks, percent }
 */
function calcProgress(tasks: { status: string; isRequired: boolean }[]) {
  const required = tasks.filter((t) => t.isRequired);
  const total = required.length;
  const completed = required.filter((t) => t.status === "completed").length;
  const inProgress = required.filter((t) => t.status === "in_progress").length;
  const notStarted = required.filter((t) => t.status === "not_started").length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { totalTasks: total, completedTasks: completed, inProgressTasks: inProgress, notStartedTasks: notStarted, percent };
}

// ─── "Building Haki Navigator" template content ────────────────────────────────
// Static, non-personalized reference content -- not user data. Shared by
// getOrCreateMyWorkspace (seeds a fresh per-user copy on first visit) and
// getPublicRoadmapPreview (a public, read-only view of the same content for
// visitors who haven't signed in yet).
export const BUILDING_HAKI_NAVIGATOR_STAGE_SEEDS: Array<{
  stageNumber: number;
  title: string;
  description: string;
  objective: string;
  estimatedTimelineLabel: string;
  tasks: Array<{ title: string; description: string; evidencePrompt: string }>;
}> = [
  {
    stageNumber: 1,
    title: "The Idea Exists",
    description: "Turn the initial idea into a clear, problem-led concept.",
    objective: "Produce a one-page concept note that defines the problem, intended users, solution hypothesis, long-term vision, and known unknowns.",
    estimatedTimelineLabel: "Planning estimate: 0–3 days",
    tasks: [
      { title: "Write a one-page concept note", description: "Summarise the idea in one page: what problem it solves, for whom, and why now.", evidencePrompt: "Attach your concept note document or paste the text as a note." },
      { title: "Define the problem clearly", description: "State the problem in one or two sentences. Avoid solution language.", evidencePrompt: "Record your problem statement as a note." },
      { title: "Describe the intended users", description: "Who will use this? Be specific about demographics, geography, and context.", evidencePrompt: "Attach a user profile or persona description." },
      { title: "State the solution hypothesis", description: "How does your idea address the problem? What assumptions are you making?", evidencePrompt: "Record your hypothesis and key assumptions." },
      { title: "Define the long-term vision", description: "Where could this be in 5–10 years if it succeeds?", evidencePrompt: "Write a short vision statement." },
      { title: "Record what is unknown", description: "List the biggest open questions and risks at this stage.", evidencePrompt: "Attach a risk or unknowns log." },
    ],
  },
  {
    stageNumber: 2,
    title: "Protecting Haki",
    description: "Establish confidentiality and IP hygiene before broad disclosure.",
    objective: "Create a private idea workspace, identify confidential material, record authorship and dates, define what may be shared, draft a disclosure log, and obtain qualified legal/IP advice where needed.",
    estimatedTimelineLabel: "Planning estimate: 1–4 weeks",
    tasks: [
      { title: "Create a private idea workspace", description: "Ensure your concept note and related materials are stored securely and privately.", evidencePrompt: "Confirm the workspace is private and note where materials are stored." },
      { title: "Identify confidential material", description: "List which parts of your idea are sensitive and should not be shared publicly.", evidencePrompt: "Attach a confidentiality classification list." },
      { title: "Record authorship and dates", description: "Document who created what and when, to establish a clear record of origin.", evidencePrompt: "Attach a dated authorship log or signed declaration." },
      { title: "Define what may be shared", description: "Decide which parts of the idea can be discussed with advisors, partners, or the public.", evidencePrompt: "Record your sharing policy as a note." },
      { title: "Draft a disclosure log", description: "Record every person or organisation you share the idea with, what was shared, and when.", evidencePrompt: "Attach your disclosure log." },
      { title: "Obtain qualified legal/IP advice", description: "Consult a Kenyan legal or IP professional to understand your options. This platform does not provide legal advice.", evidencePrompt: "Record the date, advisor, and any recommendations received (no privileged content required)." },
    ],
  },
  {
    stageNumber: 3,
    title: "Establishing the Organisation",
    description: "Decide the operating model, founding team, and early governance.",
    objective: "Identify founder roles, define a decision log, select a legal-structure research path, create a team/skills gap view, identify advisors, and create basic governance documents.",
    estimatedTimelineLabel: "Planning estimate: 2–8 weeks",
    tasks: [
      { title: "Identify founder roles", description: "Define who is responsible for what in the founding team.", evidencePrompt: "Attach a roles and responsibilities document." },
      { title: "Define a decision log", description: "Start recording key decisions, who made them, and why.", evidencePrompt: "Attach your decision log." },
      { title: "Select a legal-structure research path", description: "Research the legal structures available in Kenya (e.g. limited company, NGO, CBO, cooperative). Do not make a final decision without qualified legal advice.", evidencePrompt: "Record your research notes and the options you are considering." },
      { title: "Create a team and skills gap view", description: "Map the skills you have and the skills you need.", evidencePrompt: "Attach a team skills matrix or gap analysis." },
      { title: "Identify advisors", description: "List the advisors, mentors, or experts you plan to engage.", evidencePrompt: "Record advisor names, roles, and engagement terms." },
      { title: "Create basic governance documents", description: "Draft initial governance documents such as a founders' agreement or terms of reference.", evidencePrompt: "Attach draft governance documents." },
    ],
  },
  {
    stageNumber: 4,
    title: "Compliance and Trust",
    description: "Build privacy, safety, source-quality, and accountability foundations.",
    objective: "Create a data map, identify lawful-basis and consent needs, write a plain-language privacy notice, define moderation and complaint paths, establish source and update policies, and conduct a risk review.",
    estimatedTimelineLabel: "Planning estimate: 2–6 weeks",
    tasks: [
      { title: "Create a data map", description: "Identify what personal data you will collect, why, where it will be stored, and who can access it.", evidencePrompt: "Attach your data map or register." },
      { title: "Identify lawful basis and consent needs", description: "For each data type, identify the lawful basis under the Kenya Data Protection Act 2019.", evidencePrompt: "Record your lawful basis analysis." },
      { title: "Write a plain-language privacy notice", description: "Draft a privacy notice that citizens can understand.", evidencePrompt: "Attach your draft privacy notice." },
      { title: "Define moderation and complaint paths", description: "How will you handle harmful content, complaints, and disputes?", evidencePrompt: "Attach your moderation and complaints policy." },
      { title: "Establish source and update policies", description: "Define how you will verify sources, how often you will review them, and how you will handle corrections.", evidencePrompt: "Attach your source and editorial policy." },
      { title: "Conduct a risk review", description: "Identify the top risks to privacy, safety, and trust, and define mitigations.", evidencePrompt: "Attach your risk register." },
    ],
  },
  {
    stageNumber: 5,
    title: "Product Development",
    description: "Test the problem and deliver a secure, accessible MVP.",
    objective: "Conduct discovery interviews with consent, map priority user journeys, write prototype scope, define accessibility and mobile criteria, build and test MVP, and capture feedback and change decisions.",
    estimatedTimelineLabel: "Planning estimate: 4–16 weeks",
    tasks: [
      { title: "Conduct discovery interviews", description: "Interview at least 5 intended users with informed consent. Record findings, not personal data.", evidencePrompt: "Attach anonymised interview notes or a synthesis document." },
      { title: "Map priority user journeys", description: "Define the 2–3 most important journeys a user will take through the product.", evidencePrompt: "Attach user journey maps or flow diagrams." },
      { title: "Write prototype scope", description: "Define what the MVP will and will not include.", evidencePrompt: "Attach your MVP scope document." },
      { title: "Define accessibility and mobile criteria", description: "Set minimum accessibility and mobile-responsiveness standards before building.", evidencePrompt: "Record your accessibility and mobile criteria." },
      { title: "Build and test the MVP", description: "Build the minimum viable product and test it with real users.", evidencePrompt: "Attach test results, screenshots, or a test report." },
      { title: "Capture feedback and change decisions", description: "Record user feedback and document decisions made in response.", evidencePrompt: "Attach your feedback log and change decision record." },
    ],
  },
  {
    stageNumber: 6,
    title: "Funding and Partnership Readiness",
    description: "Prepare credible evidence, financial assumptions, and partnership outreach.",
    objective: "Build a problem/evidence pack, create a one-page pitch, model costs and runway as assumptions, prepare a pilot proposal, list funding and support routes, and request discovery meetings.",
    estimatedTimelineLabel: "Planning estimate: 2–8 weeks",
    tasks: [
      { title: "Build a problem and evidence pack", description: "Compile the evidence that the problem is real and significant.", evidencePrompt: "Attach your evidence pack or research summary." },
      { title: "Create a one-page pitch", description: "Summarise the problem, solution, impact, and ask in one page.", evidencePrompt: "Attach your pitch document." },
      { title: "Model costs and runway as assumptions", description: "Estimate costs and how long your resources will last. Label all figures as assumptions until verified.", evidencePrompt: "Attach your financial model or assumptions document." },
      { title: "Prepare a pilot proposal", description: "Define the scope, users, success measures, and timeline for a pilot.", evidencePrompt: "Attach your pilot proposal." },
      { title: "List funding and support routes", description: "Research grants, fellowships, incubators, and other support available in Kenya.", evidencePrompt: "Attach your funding and support research." },
      { title: "Request discovery meetings", description: "Reach out to prospective partners or funders for initial conversations. Do not claim endorsement before it is given.", evidencePrompt: "Record who you contacted, when, and the outcome." },
    ],
  },
  {
    stageNumber: 7,
    title: "Public Launch",
    description: "Run a controlled, supported pilot before broad public release.",
    objective: "Define pilot users, prepare onboarding, set service support hours, publish source and privacy disclosures, collect structured feedback, monitor incidents, and conduct a launch review.",
    estimatedTimelineLabel: "Planning estimate: 4–12 weeks",
    tasks: [
      { title: "Define pilot users", description: "Select a small, representative group of users for the pilot.", evidencePrompt: "Record your pilot user selection criteria and consent approach." },
      { title: "Prepare onboarding", description: "Create onboarding materials that help users understand the product and its limitations.", evidencePrompt: "Attach your onboarding materials." },
      { title: "Set service support hours", description: "Define when and how users can get help during the pilot.", evidencePrompt: "Record your support hours and contact method." },
      { title: "Publish source and privacy disclosures", description: "Make your source policy and privacy notice publicly accessible before launch.", evidencePrompt: "Attach links to published disclosures." },
      { title: "Collect structured feedback", description: "Use a structured method to collect feedback from pilot users.", evidencePrompt: "Attach your feedback form and collected responses." },
      { title: "Monitor incidents and conduct launch review", description: "Track incidents during the pilot and conduct a formal review at the end.", evidencePrompt: "Attach your incident log and launch review report." },
    ],
  },
  {
    stageNumber: 8,
    title: "Scale and Impact",
    description: "Expand responsibly with measurable public value and institutional accountability.",
    objective: "Define impact metrics, create a data-quality review cadence, select expansion criteria, document partnership controls, publish transparent methodology where appropriate, and review equity and accessibility.",
    estimatedTimelineLabel: "Planning estimate: ongoing",
    tasks: [
      { title: "Define impact metrics", description: "Identify how you will measure the public value your product creates.", evidencePrompt: "Attach your impact measurement framework." },
      { title: "Create a data-quality review cadence", description: "Define how often you will review and update your data and knowledge base.", evidencePrompt: "Record your review schedule and process." },
      { title: "Select expansion criteria", description: "Define what must be true before you expand to new geographies, user groups, or features.", evidencePrompt: "Attach your expansion criteria document." },
      { title: "Document partnership controls", description: "Define the governance and accountability controls for any formal partnerships.", evidencePrompt: "Attach your partnership governance framework." },
      { title: "Publish transparent methodology", description: "Where you make public claims about data, scores, or performance, publish your methodology.", evidencePrompt: "Attach links to published methodology documents." },
      { title: "Review equity and accessibility", description: "Assess whether the product is equitably accessible to all intended users, including those with disabilities, low literacy, or limited connectivity.", evidencePrompt: "Attach your equity and accessibility review." },
    ],
  },
];

// ─── Router ───────────────────────────────────────────────────────────────────

export const founderRouter = router({
  /**
   * Public, read-only preview of the "Building Haki Navigator" template --
   * no auth, no workspace creation, no personalization. Lets a visitor see
   * what the roadmap actually contains before deciding to sign in and start
   * their own tracked copy (getOrCreateMyWorkspace does that, seeded from
   * this exact same content).
   */
  getPublicRoadmapPreview: publicProcedure.query(() => ({
    title: "Building Haki Navigator",
    subtitle: "From idea to national project",
    stages: BUILDING_HAKI_NAVIGATOR_STAGE_SEEDS,
  })),

  /**
   * Get the founder's workspace by slug, including all stages and tasks.
   * Returns null if the workspace does not exist or is not accessible.
   */
  getWorkspace: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return null;
      const userId = ctx.user.id;

      const [ws] = await db
        .select()
        .from(founderWorkspaces)
        .where(and(eq(founderWorkspaces.slug, input.slug), eq(founderWorkspaces.isArchived, false)))
        .limit(1);
      if (!ws) return null;

      // Access check: owner or member
      if (ws.ownerId !== userId) {
        const [member] = await db
          .select()
          .from(workspaceMembers)
          .where(and(eq(workspaceMembers.workspaceId, ws.id), eq(workspaceMembers.userId, userId)))
          .limit(1);
        if (!member) return null; // silently return null — do not reveal existence
      }

      const stages = await db
        .select()
        .from(roadmapStages)
        .where(eq(roadmapStages.workspaceId, ws.id))
        .orderBy(asc(roadmapStages.stageNumber));

      const tasks = await db
        .select()
        .from(roadmapTasks)
        .where(eq(roadmapTasks.workspaceId, ws.id))
        .orderBy(asc(roadmapTasks.stageId), asc(roadmapTasks.taskOrder));

      const gates = await db
        .select()
        .from(stageGates)
        .where(eq(stageGates.workspaceId, ws.id))
        .orderBy(asc(stageGates.fromStageNumber));

      const progress = calcProgress(tasks);

      // Attach tasks to stages
      const stagesWithTasks = stages.map((stage: any) => ({
        ...stage,
        tasks: tasks.filter((t: any) => t.stageId === stage.id),
        gate: gates.find((g: any) => g.fromStageNumber === stage.stageNumber) ?? null,
      }));

      return { workspace: ws, stages: stagesWithTasks, progress };
    }),

  /**
   * Get or auto-create the founder's own workspace for the "building-haki-navigator" template.
   * On first call this creates the workspace, seeds all 8 stages and their tasks.
   */
  getOrCreateMyWorkspace: protectedProcedure.query(async ({ ctx }) => {
    try {
    const db = await getDb();
    if (!db) return null;
    const userId = ctx.user.id;
    const slug = `building-haki-navigator`;

    // Check if workspace already exists for this user
    const existing = await db
      .select()
      .from(founderWorkspaces)
      .where(and(eq(founderWorkspaces.slug, slug), eq(founderWorkspaces.ownerId, userId)))
      .limit(1);

    if (existing.length > 0) {
      // Fetch full workspace
      const ws = existing[0];
      const stages = await db
        .select()
        .from(roadmapStages)
        .where(eq(roadmapStages.workspaceId, ws.id))
        .orderBy(asc(roadmapStages.stageNumber));
      const tasks = await db
        .select()
        .from(roadmapTasks)
        .where(eq(roadmapTasks.workspaceId, ws.id))
        .orderBy(asc(roadmapTasks.stageId), asc(roadmapTasks.taskOrder));
      const gates = await db
        .select()
        .from(stageGates)
        .where(eq(stageGates.workspaceId, ws.id))
        .orderBy(asc(stageGates.fromStageNumber));
      const progress = calcProgress(tasks);
      const stagesWithTasks = stages.map((stage: any) => ({
        ...stage,
        tasks: tasks.filter((t: any) => t.stageId === stage.id),
        gate: gates.find((g: any) => g.fromStageNumber === stage.stageNumber) ?? null,
      }));
      return { workspace: ws, stages: stagesWithTasks, progress };
    }

    // Create workspace
    const insertResult = await db.insert(founderWorkspaces).values({
      ownerId: userId,
      slug,
      title: "Building Haki Navigator",
      subtitle: "From idea to national project",
      templateId: "haki-navigator-v1",
    });
    const workspaceId = Number((insertResult as any).insertId ?? (insertResult as any)[0]?.insertId ?? 0);
    if (!workspaceId) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create workspace." });

    // Seed owner as workspace member
    await db.insert(workspaceMembers).values({ workspaceId, userId, role: "owner" });

    // Seed 8 stages
    const STAGE_SEEDS = BUILDING_HAKI_NAVIGATOR_STAGE_SEEDS;

    for (const stageSeed of STAGE_SEEDS) {
      const stageInsert = await db.insert(roadmapStages).values({
        workspaceId,
        stageNumber: stageSeed.stageNumber,
        title: stageSeed.title,
        description: stageSeed.description,
        objective: stageSeed.objective,
        estimatedTimelineLabel: stageSeed.estimatedTimelineLabel,
        // Stage 1 is unlocked by default
        unlockedAt: stageSeed.stageNumber === 1 ? new Date() : null,
        status: "not_started",
      });
      const stageId = Number((stageInsert as any).insertId ?? (stageInsert as any)[0]?.insertId ?? 0);
      if (!stageId) continue;

      for (let i = 0; i < stageSeed.tasks.length; i++) {
        const task = stageSeed.tasks[i];
        await db.insert(roadmapTasks).values({
          stageId,
          workspaceId,
          taskOrder: i + 1,
          title: task.title,
          description: task.description,
          evidencePrompt: task.evidencePrompt,
          isRequired: true,
          status: "not_started",
        });
      }

      // Create a stage gate between this stage and the next
      if (stageSeed.stageNumber < 8) {
        await db.insert(stageGates).values({
          workspaceId,
          fromStageNumber: stageSeed.stageNumber,
          toStageNumber: stageSeed.stageNumber + 1,
          gateType: "all_required_tasks",
          isSatisfied: false,
        });
      }
    }

    await audit(db, workspaceId, userId, "workspace_created", "workspace", workspaceId);

    // Return the full workspace
    const stages = await db
      .select()
      .from(roadmapStages)
      .where(eq(roadmapStages.workspaceId, workspaceId))
      .orderBy(asc(roadmapStages.stageNumber));
    const tasks = await db
      .select()
      .from(roadmapTasks)
      .where(eq(roadmapTasks.workspaceId, workspaceId))
      .orderBy(asc(roadmapTasks.stageId), asc(roadmapTasks.taskOrder));
    const gates = await db
      .select()
      .from(stageGates)
      .where(eq(stageGates.workspaceId, workspaceId))
      .orderBy(asc(stageGates.fromStageNumber));
    const [ws] = await db
      .select()
      .from(founderWorkspaces)
      .where(eq(founderWorkspaces.id, workspaceId))
      .limit(1);
    const progress = calcProgress(tasks);
    const stagesWithTasks = stages.map((stage: any) => ({
      ...stage,
      tasks: tasks.filter((t: any) => t.stageId === stage.id),
      gate: gates.find((g: any) => g.fromStageNumber === stage.stageNumber) ?? null,
    }));
    return { workspace: ws, stages: stagesWithTasks, progress };
    } catch (err) {
      console.warn("[founder.getOrCreateMyWorkspace] DB error, returning null:", (err as Error).message);
      return null;
    }
  }),

  /**
   * Update a task's status (not_started → in_progress → completed).
   * Automatically recalculates stage status and checks stage gate.
   */
  updateTaskStatus: protectedProcedure
    .input(z.object({
      taskId: z.number(),
      workspaceId: z.number(),
      status: z.enum(["not_started", "in_progress", "awaiting_evidence", "completed", "skipped"]),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable." });
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId);

      const completedAt = input.status === "completed" ? new Date() : null;
      await db
        .update(roadmapTasks)
        .set({
          status: input.status,
          completedAt,
          completedBy: input.status === "completed" ? userId : null,
          notes: input.notes ?? null,
        })
        .where(and(eq(roadmapTasks.id, input.taskId), eq(roadmapTasks.workspaceId, input.workspaceId)));

      await audit(db, input.workspaceId, userId, "task_status_updated", "task", input.taskId, { status: input.status });

      // Recalculate stage status
      const [task] = await db.select().from(roadmapTasks).where(eq(roadmapTasks.id, input.taskId)).limit(1);
      if (task) {
        const stageTasks = await db.select().from(roadmapTasks).where(eq(roadmapTasks.stageId, task.stageId));
        const required = stageTasks.filter((t) => t.isRequired);
        const allDone = required.every((t) => t.status === "completed" || t.status === "skipped");
        const anyInProgress = required.some((t) => t.status === "in_progress");
        const newStageStatus = allDone ? "completed" : anyInProgress ? "in_progress" : "not_started";
        await db
          .update(roadmapStages)
          .set({ status: newStageStatus as any, completedAt: allDone ? new Date() : null })
          .where(eq(roadmapStages.id, task.stageId));

        // If stage completed, check gate and unlock next stage
        if (allDone) {
          const [stage] = await db.select().from(roadmapStages).where(eq(roadmapStages.id, task.stageId)).limit(1);
          if (stage) {
            const [gate] = await db
              .select()
              .from(stageGates)
              .where(and(eq(stageGates.workspaceId, input.workspaceId), eq(stageGates.fromStageNumber, stage.stageNumber)))
              .limit(1);
            if (gate && !gate.isSatisfied) {
              await db
                .update(stageGates)
                .set({ isSatisfied: true, satisfiedAt: new Date(), satisfiedBy: userId })
                .where(eq(stageGates.id, gate.id));
              // Unlock next stage
              await db
                .update(roadmapStages)
                .set({ unlockedAt: new Date() })
                .where(and(eq(roadmapStages.workspaceId, input.workspaceId), eq(roadmapStages.stageNumber, gate.toStageNumber)));
              await audit(db, input.workspaceId, userId, "stage_unlocked", "stage", gate.toStageNumber);
            }
          }
        }
      }

      return { success: true };
    }),

  /**
   * Get the next incomplete task across all unlocked stages.
   * Returns null if all tasks are complete.
   */
  getNextAction: protectedProcedure
    .input(z.object({ workspaceId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return null;
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId);

      // Get all unlocked stages ordered by stageNumber
      const unlockedStages = await db
        .select()
        .from(roadmapStages)
        .where(and(eq(roadmapStages.workspaceId, input.workspaceId)))
        .orderBy(asc(roadmapStages.stageNumber));

      for (const stage of unlockedStages) {
        if (!stage.unlockedAt) continue; // stage is locked
        if (stage.status === "completed") continue;
        const tasks = await db
          .select()
          .from(roadmapTasks)
          .where(and(eq(roadmapTasks.stageId, stage.id), eq(roadmapTasks.workspaceId, input.workspaceId)))
          .orderBy(asc(roadmapTasks.taskOrder));
        const next = tasks.find((t) => t.status === "not_started" || t.status === "in_progress");
        if (next) return { stage, task: next };
      }
      return null;
    }),

  /**
   * Add evidence to a task.
   */
  addEvidence: protectedProcedure
    .input(z.object({
      taskId: z.number(),
      workspaceId: z.number(),
      evidenceType: z.enum(["document", "note", "link", "decision_log", "external_ref"]),
      title: z.string().min(1).max(255),
      content: z.string().optional(),
      storageKey: z.string().optional(),
      mimeType: z.string().optional(),
      isConfidential: z.boolean().default(true),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable." });
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId);

      const result = await db.insert(taskEvidence).values({
        taskId: input.taskId,
        workspaceId: input.workspaceId,
        uploadedBy: userId,
        evidenceType: input.evidenceType,
        title: input.title,
        content: input.content ?? null,
        storageKey: input.storageKey ?? null,
        mimeType: input.mimeType ?? null,
        isConfidential: input.isConfidential,
      });
      const evidenceId = Number((result as any).insertId ?? (result as any)[0]?.insertId ?? 0);
      await audit(db, input.workspaceId, userId, "evidence_added", "task_evidence", evidenceId, { taskId: input.taskId });
      return { success: true, evidenceId };
    }),

  /**
   * Get evidence for a specific task.
   */
  getTaskEvidence: protectedProcedure
    .input(z.object({ taskId: z.number(), workspaceId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId);
      return db
        .select()
        .from(taskEvidence)
        .where(and(eq(taskEvidence.taskId, input.taskId), eq(taskEvidence.workspaceId, input.workspaceId), eq(taskEvidence.isSuperseded, false)))
        .orderBy(desc(taskEvidence.createdAt));
    }),

  /**
   * Get the audit trail for a workspace (owner only).
   */
  getAuditTrail: protectedProcedure
    .input(z.object({ workspaceId: z.number(), limit: z.number().default(50) }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId, true);
      return db
        .select()
        .from(workspaceAuditEvents)
        .where(eq(workspaceAuditEvents.workspaceId, input.workspaceId))
        .orderBy(desc(workspaceAuditEvents.createdAt))
        .limit(input.limit);
    }),

    /**
   * Get all members of a workspace (owner + collaborators).
   * Accessible to the workspace owner and all members.
   */
  getWorkspaceMembers: protectedProcedure
    .input(z.object({ workspaceId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId);
      // Fetch members joined with user display info
      const members = await db
        .select({
          id: workspaceMembers.id,
          userId: workspaceMembers.userId,
          role: workspaceMembers.role,
          invitedBy: workspaceMembers.invitedBy,
          acceptedAt: workspaceMembers.acceptedAt,
          createdAt: workspaceMembers.createdAt,
          userName: users.name,
          userEmail: users.email,
        })
        .from(workspaceMembers)
        .leftJoin(users, eq(users.id, workspaceMembers.userId))
        .where(eq(workspaceMembers.workspaceId, input.workspaceId))
        .orderBy(asc(workspaceMembers.createdAt));
      return members;
    }),

  /**
   * Invite a collaborator by email.
   * Looks up the user by email, then inserts a workspace_members record.
   * Owner-only action.
   */
  inviteCollaborator: protectedProcedure
    .input(z.object({
      workspaceId: z.number(),
      email: z.string().email(),
      role: z.enum(["collaborator", "advisor", "reviewer"]).default("collaborator"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId, true);
      // Look up the invitee by email
      const [invitee] = await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);
      if (!invitee) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `No Haki Navigator account found for ${input.email}. They must sign up first.`,
        });
      }
      if (invitee.id === userId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot invite yourself." });
      }
      // Check if already a member
      const [existing] = await db
        .select({ id: workspaceMembers.id })
        .from(workspaceMembers)
        .where(and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          eq(workspaceMembers.userId, invitee.id),
        ))
        .limit(1);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: `${input.email} is already a member of this workspace.` });
      }
      await db.insert(workspaceMembers).values({
        workspaceId: input.workspaceId,
        userId: invitee.id,
        role: input.role,
        invitedBy: userId,
        acceptedAt: new Date(), // auto-accept (no email flow yet)
      });
      await audit(db, input.workspaceId, userId, "collaborator_invited", "user", invitee.id, {
        email: input.email,
        role: input.role,
      });
      return { success: true, invitee: { id: invitee.id, name: invitee.name, email: invitee.email } };
    }),

  /**
   * Remove a collaborator from the workspace.
   * Owner-only. Cannot remove the owner themselves.
   */
  removeCollaborator: protectedProcedure
    .input(z.object({
      workspaceId: z.number(),
      memberId: z.number(), // workspaceMembers.id (not userId)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });
      const userId = ctx.user.id;
      await assertWorkspaceAccess(db, input.workspaceId, userId, true);
      const [member] = await db
        .select()
        .from(workspaceMembers)
        .where(and(
          eq(workspaceMembers.id, input.memberId),
          eq(workspaceMembers.workspaceId, input.workspaceId),
        ))
        .limit(1);
      if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "Member not found." });
      if (member.role === "owner") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "The workspace owner cannot be removed." });
      }
      await db
        .delete(workspaceMembers)
        .where(eq(workspaceMembers.id, input.memberId));
      await audit(db, input.workspaceId, userId, "collaborator_removed", "user", member.userId, {
        role: member.role,
      });
      return { success: true };
    }),

  /**
   * Get a lightweight progress summary for the Home page panel.
   */
    getHomeSummary: protectedProcedure.query(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) return null;
      const userId = ctx.user.id;

      const [ws] = await db
        .select()
        .from(founderWorkspaces)
        .where(and(eq(founderWorkspaces.ownerId, userId), eq(founderWorkspaces.isArchived, false)))
        .limit(1);

      if (!ws) return null;

      const tasks = await db
        .select({ status: roadmapTasks.status, isRequired: roadmapTasks.isRequired })
        .from(roadmapTasks)
        .where(eq(roadmapTasks.workspaceId, ws.id));

      const progress = calcProgress(tasks);
      return { workspace: ws, progress };
    } catch (err) {
      console.warn("[founder.getHomeSummary] DB error, returning null:", (err as Error).message);
      return null;
    }
  }),

  /**
   * Admin: Get all founder workspaces with owner info and progress.
   */
  adminGetAllWorkspaces: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });

    const workspaces = await db
      .select({
        id: founderWorkspaces.id,
        slug: founderWorkspaces.slug,
        title: founderWorkspaces.title,
        ownerId: founderWorkspaces.ownerId,
        isArchived: founderWorkspaces.isArchived,
        createdAt: founderWorkspaces.createdAt,
        ownerName: users.name,
        ownerEmail: users.email,
      })
      .from(founderWorkspaces)
      .leftJoin(users, eq(users.id, founderWorkspaces.ownerId))
      .where(eq(founderWorkspaces.isArchived, false))
      .orderBy(desc(founderWorkspaces.createdAt));

    // Calculate progress for each workspace
    const workspacesWithProgress = await Promise.all(
      workspaces.map(async (ws) => {
        const tasks = await db
          .select({ status: roadmapTasks.status, isRequired: roadmapTasks.isRequired })
          .from(roadmapTasks)
          .where(eq(roadmapTasks.workspaceId, ws.id));
        
        return {
          ...ws,
          progress: calcProgress(tasks),
        };
      })
    );

    return workspacesWithProgress;
  }),

  /**
   * Admin: Get full workspace detail (stages + tasks) for any workspace ID.
   */
  adminGetWorkspace: adminProcedure
    .input(z.object({ workspaceId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });

      const [ws] = await db
        .select({
          id: founderWorkspaces.id,
          slug: founderWorkspaces.slug,
          title: founderWorkspaces.title,
          ownerId: founderWorkspaces.ownerId,
          createdAt: founderWorkspaces.createdAt,
          ownerName: users.name,
          ownerEmail: users.email,
        })
        .from(founderWorkspaces)
        .leftJoin(users, eq(users.id, founderWorkspaces.ownerId))
        .where(eq(founderWorkspaces.id, input.workspaceId))
        .limit(1);

      if (!ws) throw new TRPCError({ code: "NOT_FOUND", message: "Workspace not found." });

      const stages = await db
        .select()
        .from(roadmapStages)
        .where(eq(roadmapStages.workspaceId, ws.id))
        .orderBy(asc(roadmapStages.stageNumber));

      const tasks = await db
        .select()
        .from(roadmapTasks)
        .where(eq(roadmapTasks.workspaceId, ws.id))
        .orderBy(asc(roadmapTasks.stageId), asc(roadmapTasks.taskOrder));

      return {
        workspace: ws,
        stages: stages.map(s => ({
          ...s,
          tasks: tasks.filter(t => t.stageId === s.id),
        })),
        progress: calcProgress(tasks),
      };
    }),

  /**
   * Get all data for a workspace to be exported.
   * Scoped to the requesting user.
   */
  getExportData: protectedProcedure
    .input(z.object({ workspaceId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable." });
      const userId = ctx.user.id;

      const ws = await assertWorkspaceAccess(db, input.workspaceId, userId);

      const stages = await db
        .select()
        .from(roadmapStages)
        .where(eq(roadmapStages.workspaceId, ws.id))
        .orderBy(asc(roadmapStages.stageNumber));

      const tasks = await db
        .select()
        .from(roadmapTasks)
        .where(eq(roadmapTasks.workspaceId, ws.id))
        .orderBy(asc(roadmapTasks.stageId), asc(roadmapTasks.taskOrder));

      const evidence = await db
        .select()
        .from(taskEvidence)
        .where(eq(taskEvidence.workspaceId, ws.id))
        .orderBy(desc(taskEvidence.createdAt));

      return {
        workspace: ws,
        stages: stages.map(s => ({
          ...s,
          tasks: tasks.filter(t => t.stageId === s.id).map(t => ({
            ...t,
            evidence: evidence.filter(e => e.taskId === t.id),
          })),
        })),
        progress: calcProgress(tasks),
      };
    }),
});
