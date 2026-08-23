import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import {
  incidentDimensions,
  incidentSubjects,
  incidents,
  pathwayBindings,
  pathways,
  pathwayInstances,
  pathwayStages,
  stageInstances,
  questionAnswers,
  emergencyAuditEvents,
} from "../../drizzle/schema";
import { evaluateCondition } from "./evaluateCondition";
import type { ConditionContext } from "./types";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

async function buildConditionContext(db: Db, dimensionId: number): Promise<ConditionContext> {
  const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, dimensionId)).limit(1);
  if (!dimension) return {};
  const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);

  const answerRows = await db.select().from(questionAnswers).where(eq(questionAnswers.dimensionId, dimensionId));
  // Most recent answer per question wins -- an append-only log, not an
  // upsert, so a re-asked question's history stays auditable.
  const answers: Record<string, string> = {};
  const byQuestion = new Map<number, { value: string; createdAt: Date }>();
  for (const row of answerRows) {
    const existing = byQuestion.get(row.questionId);
    if (!existing || row.createdAt > existing.createdAt) {
      byQuestion.set(row.questionId, { value: row.answerValue, createdAt: row.createdAt });
    }
  }
  if (byQuestion.size > 0) {
    const { questions } = await import("../../drizzle/schema");
    const questionRows = await db.select().from(questions).where(inArray(questions.id, [...byQuestion.keys()]));
    for (const q of questionRows) {
      const entry = byQuestion.get(q.id);
      if (entry) answers[q.key] = entry.value;
    }
  }

  return {
    isMinor: subject?.isMinor ?? false,
    severity: dimension.severity,
    answers,
  };
}

async function recordAuditEvent(db: Db, params: { entityType: string; entityId: number; eventType: string; description?: string; metadata?: unknown }): Promise<void> {
  await db.insert(emergencyAuditEvents).values({
    entityType: params.entityType,
    entityId: params.entityId,
    eventType: params.eventType,
    description: params.description ?? null,
    metadata: params.metadata ?? null,
  } as any);
}

/**
 * Composes the response for one incident_dimensions row: finds every
 * pathway_binding whose dimensionTypeId matches (and, if set, whose
 * scenarioId matches the dimension's own incident scenario), and creates a
 * pathway_instance + its first stage_instance for every "required" binding
 * and every "conditional" binding whose condition already evaluates true.
 * "optional" bindings never auto-instantiate -- see activateOptionalPathway
 * in server/routers/emergency.ts for the explicit human-action path.
 *
 * Deliberately defensive: called additively from reportIncident/addDimension
 * (server/routers/emergency.ts), wrapped there so a failure here can never
 * block incident/dimension creation itself.
 */
export async function activatePathwaysForDimension(db: Db, dimensionId: number): Promise<void> {
  const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, dimensionId)).limit(1);
  if (!dimension) return;
  const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
  if (!subject) return;
  const [incident] = await db.select().from(incidents).where(eq(incidents.id, subject.incidentId)).limit(1);

  const bindings = await db.select().from(pathwayBindings).where(
    and(eq(pathwayBindings.dimensionTypeId, dimension.dimensionTypeId), eq(pathwayBindings.isActive, true)),
  );
  const scopedBindings = bindings.filter((b) => b.scenarioId === null || b.scenarioId === incident?.scenarioId);
  if (scopedBindings.length === 0) return;

  // Which pathways already have an active/completed instance on this
  // dimension -- never create a second instance for the same pathway from
  // the same binding evaluation pass (idempotent re-entry, since
  // answerQuestion re-runs this for the whole dimension).
  const existingInstances = await db.select().from(pathwayInstances).where(eq(pathwayInstances.dimensionId, dimensionId));
  const existingPathwayIds = new Set(existingInstances.map((pi) => pi.pathwayId));

  const context = await buildConditionContext(db, dimensionId);

  for (const binding of scopedBindings) {
    if (existingPathwayIds.has(binding.pathwayId)) continue;
    if (binding.activationType === "optional") continue;
    if (binding.activationType === "conditional" && !evaluateCondition(binding.activationCondition, context)) continue;

    const [pathway] = await db.select().from(pathways).where(eq(pathways.id, binding.pathwayId)).limit(1);
    if (!pathway) continue;

    const firstStage = (await db.select().from(pathwayStages)
      .where(eq(pathwayStages.pathwayId, binding.pathwayId))
      .orderBy(pathwayStages.sequenceOrder))[0];

    const [instance] = await db.insert(pathwayInstances).values({
      dimensionId,
      pathwayId: binding.pathwayId,
      bindingId: binding.id,
      status: "active",
      currentStageId: firstStage?.id ?? null,
    } as any).returning();

    if (firstStage) {
      await db.insert(stageInstances).values({
        pathwayInstanceId: instance.id,
        stageId: firstStage.id,
        status: "active",
        startedAt: new Date(),
      } as any);
    }

    await recordAuditEvent(db, {
      entityType: "pathway_instance",
      entityId: instance.id,
      eventType: "activated",
      description: `Pathway "${pathway.key}" activated for dimension ${dimensionId} (${binding.activationType}).`,
      metadata: { pathwayKey: pathway.key, dimensionId, activationType: binding.activationType },
    });
  }
}
