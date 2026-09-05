/**
 * CIPE USSD Gateway -- Web + Mobile + USSD (*777#) parity (September 20
 * launch mandate requirement #5).
 *
 * Implements the standard Africa's Talking (and equivalent Kenyan telco
 * aggregator) USSD callback contract: the gateway POSTs
 * application/x-www-form-urlencoded with sessionId/serviceCode/phoneNumber/
 * text on every keypress (a fresh stateless HTTP request per screen -- the
 * SAME sessionId ties them together), and expects a plain-text response
 * that starts with "CON " (continue -- show another menu, session stays
 * open) or "END " (terminate -- final message, session closes). `text`
 * accumulates every input across the whole session joined by "*"; this
 * handler only ever looks at the LAST segment, using ussd_sessions
 * (server-side, keyed by sessionId) to know what screen that latest input
 * answers -- exactly how a real USSD gateway integration works, since the
 * telco itself is stateless between requests.
 *
 * Critically: this does NOT reimplement voting. Every vote a USSD caller
 * casts goes through the exact same `polls.submitResponse` tRPC procedure
 * the website calls (via appRouter.createCaller), landing in the exact
 * same civic_poll_responses table, subject to the exact same immutability
 * triggers (migration 0075) and status/eligibility checks -- there is no
 * parallel USSD questionnaire or response store, satisfying the mandate's
 * explicit "Do not create a separate USSD version of the questionnaire."
 * Every list this gateway shows (research topics, questions within a
 * topic, answer options) is paginated over the SAME full list the website
 * shows -- never a truncated subset -- so a caller can always reach every
 * real topic/question/option via "N. More", satisfying full web/USSD
 * parity regardless of how many research projects exist.
 *
 * A future WhatsApp/SMS/IVR channel would be another thin adapter exactly
 * like this one, calling the same appRouter procedures.
 */
import type { Express, Request, Response } from "express";
import express from "express";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { ussdSessions, civicPolls } from "../../drizzle/schema";
import { appRouter } from "../routers";
import type { TrpcContext } from "./context";

const PAGE_SIZE = 7; // 7 real items + 1 reserved "More" line keeps a screen within the ~160-182 char USSD limit
const MAX_LABEL_LEN = 34;

function truncate(s: string, max = MAX_LABEL_LEN): string {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function ussdContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function getOrCreateSession(db: any, sessionId: string, phoneNumber: string) {
  const [existing] = await db.select().from(ussdSessions).where(eq(ussdSessions.sessionId, sessionId)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(ussdSessions).values({ sessionId, phoneNumber, currentStep: "topic_menu" }).returning();
  return created;
}

async function updateSession(db: any, id: number, patch: Record<string, unknown>) {
  await db.update(ussdSessions).set({ ...patch, updatedAt: new Date() }).where(eq(ussdSessions.id, id));
}

/** The last segment of the gateway's accumulated `text` field -- the input that answers whatever screen we're currently on. */
function lastInput(text: string): string {
  if (!text) return "";
  const parts = text.split("*");
  return parts[parts.length - 1]?.trim() ?? "";
}

/**
 * Renders one page of a full item list as a numbered USSD menu, with a
 * trailing "More" entry when items remain beyond this page -- so a list
 * longer than PAGE_SIZE is never silently truncated, just paginated.
 * Returns the rendered lines and the ids actually shown this page (so the
 * caller can map "pressed 3" back to the right underlying item).
 */
function paginate<T>(allItems: T[], pageOffset: number): { pageItems: T[]; hasMore: boolean; moreIndex: number } {
  const pageItems = allItems.slice(pageOffset, pageOffset + PAGE_SIZE);
  const hasMore = pageOffset + PAGE_SIZE < allItems.length;
  return { pageItems, hasMore, moreIndex: pageItems.length + 1 };
}

export function registerUssdGateway(app: Express) {
  app.post("/api/ussd/cipe", express.urlencoded({ extended: true }), async (req: Request, res: Response) => {
    res.set("Content-Type", "text/plain");
    try {
      const sessionId = String(req.body.sessionId ?? "");
      const phoneNumber = String(req.body.phoneNumber ?? "");
      const text = String(req.body.text ?? "");
      if (!sessionId || !phoneNumber) {
        return res.send("END Session error. Please dial *777# again.");
      }

      const db = await getDb();
      if (!db) return res.send("END HAKI CIPE is temporarily unavailable. Please try again shortly.");

      const session = await getOrCreateSession(db, sessionId, phoneNumber);
      const input = lastInput(text);
      const caller = appRouter.createCaller(ussdContext());

      // ── Screen 1: root menu (text == "") ─────────────────────────────
      if (text === "") {
        return res.send("CON Welcome to HAKI CIPE\nCivic Intelligence & Participation Engine\n1. National Research Polls\n0. Exit");
      }

      // ── Screen 2: root menu selection -> list ALL published research topics (paginated) ──
      if (session.currentStep === "topic_menu") {
        if (input !== "1") {
          return res.send("END Thank you for using HAKI CIPE.");
        }
        const projects = await caller.polls.listResearchProjects();
        if (!projects.length) {
          return res.send("END No research polls are open right now. Please check back soon.");
        }
        const { pageItems, hasMore, moreIndex } = paginate(projects, 0);
        await updateSession(db, session.id, {
          currentStep: "project_menu",
          stateJson: { allProjectIds: projects.map((p: any) => p.id), pageOffset: 0 },
        });
        const lines = pageItems.map((p: any, i: number) => `${i + 1}. ${truncate(p.title)}`);
        if (hasMore) lines.push(`${moreIndex}. More topics`);
        return res.send(`CON Choose a topic:\n${lines.join("\n")}`);
      }

      // ── Screen 3: topic selected (or "More" requested) -> list its questions ──
      if (session.currentStep === "project_menu") {
        const state = (session.stateJson ?? {}) as { allProjectIds?: number[]; pageOffset?: number };
        const allIds = state.allProjectIds ?? [];
        const pageOffset = state.pageOffset ?? 0;
        const { pageItems, hasMore, moreIndex } = paginate(allIds, pageOffset);
        const selection = Number(input);

        if (hasMore && selection === moreIndex) {
          const nextOffset = pageOffset + PAGE_SIZE;
          const projects = await caller.polls.listResearchProjects();
          const next = paginate(allIds, nextOffset);
          await updateSession(db, session.id, { stateJson: { allProjectIds: allIds, pageOffset: nextOffset } });
          const lines = next.pageItems.map((id: any, i: number) => {
            const p = projects.find((pr: any) => pr.id === id);
            return `${i + 1}. ${truncate(p?.title ?? "Untitled")}`;
          });
          if (next.hasMore) lines.push(`${next.moreIndex}. More topics`);
          return res.send(`CON Choose a topic:\n${lines.join("\n")}`);
        }

        const idx = selection - 1;
        const projectId = pageItems[idx];
        if (!projectId) {
          return res.send("END Invalid selection. Please dial *777# again.");
        }
        const { project, polls } = await caller.polls.getResearchProjectWithPolls({ researchProjectId: projectId });
        const votablePolls = polls.filter((p: any) => p.status === "active");
        if (!votablePolls.length) {
          return res.send("END This topic has no open questions right now.");
        }
        const page = paginate(votablePolls, 0);
        // getResearchProjectWithPolls returns polls in the citizen-facing
        // shape (id: "poll-N", matching every other polls.ts procedure's
        // convention) -- strip that prefix before storing, since this gets
        // used for a raw integer civic_polls.id lookup below.
        const allPollIds = votablePolls.map((p: any) => Number(String(p.id).replace(/^poll-/, "")));
        await updateSession(db, session.id, {
          currentStep: "poll_menu",
          selectedProjectId: project.id,
          stateJson: { allPollIds, pageOffset: 0 },
        });
        const lines = page.pageItems.map((p: any, i: number) => `${i + 1}. ${truncate(p.question)}`);
        if (page.hasMore) lines.push(`${page.moreIndex}. More questions`);
        return res.send(`CON ${truncate(project.title, 40)}\n${lines.join("\n")}`);
      }

      // ── Screen 4: question selected (or "More" requested) -> list its answer options ──
      if (session.currentStep === "poll_menu") {
        const state = (session.stateJson ?? {}) as { allPollIds?: number[]; pageOffset?: number };
        const allIds = state.allPollIds ?? [];
        const pageOffset = state.pageOffset ?? 0;
        const { pageItems, hasMore, moreIndex } = paginate(allIds, pageOffset);
        const selection = Number(input);

        if (hasMore && selection === moreIndex) {
          const nextOffset = pageOffset + PAGE_SIZE;
          const next = paginate(allIds, nextOffset);
          const allRows = await Promise.all(next.pageItems.map((id) => db.select().from(civicPolls).where(eq(civicPolls.id, id)).then((r: any[]) => r[0])));
          await updateSession(db, session.id, { stateJson: { allPollIds: allIds, pageOffset: nextOffset } });
          const lines = allRows.map((p: any, i: number) => `${i + 1}. ${truncate(p.question)}`);
          if (next.hasMore) lines.push(`${next.moreIndex}. More questions`);
          return res.send(`CON Choose a question:\n${lines.join("\n")}`);
        }

        const idx = selection - 1;
        const pollId = pageItems[idx];
        if (!pollId) {
          return res.send("END Invalid selection. Please dial *777# again.");
        }
        const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, pollId)).limit(1);
        if (!poll) {
          return res.send("END This question is no longer available.");
        }
        const options: Array<{ id: string; label: string }> = Array.isArray(poll.optionsJson) ? (poll.optionsJson as any) : [];
        if (!options.length) {
          return res.send("END This question has no answer options configured.");
        }
        const page = paginate(options, 0);
        await updateSession(db, session.id, {
          currentStep: "answering",
          selectedPollId: pollId,
          stateJson: { allOptionIds: options.map((o) => o.id), pageOffset: 0 },
        });
        const lines = page.pageItems.map((o, i) => `${i + 1}. ${truncate(o.label)}`);
        if (page.hasMore) lines.push(`${page.moreIndex}. More options`);
        return res.send(`CON ${truncate(poll.question, 60)}\n${lines.join("\n")}`);
      }

      // ── Screen 5: answer selected (or "More" requested) -> submit the REAL vote ──
      if (session.currentStep === "answering") {
        const state = (session.stateJson ?? {}) as { allOptionIds?: string[]; pageOffset?: number };
        const allIds = state.allOptionIds ?? [];
        const pageOffset = state.pageOffset ?? 0;
        const { pageItems, hasMore, moreIndex } = paginate(allIds, pageOffset);
        const selection = Number(input);

        if (hasMore && selection === moreIndex) {
          const nextOffset = pageOffset + PAGE_SIZE;
          const [poll] = session.selectedPollId ? await db.select().from(civicPolls).where(eq(civicPolls.id, session.selectedPollId)) : [];
          const options: Array<{ id: string; label: string }> = Array.isArray(poll?.optionsJson) ? (poll.optionsJson as any) : [];
          const next = paginate(allIds, nextOffset);
          await updateSession(db, session.id, { stateJson: { allOptionIds: allIds, pageOffset: nextOffset } });
          const lines = next.pageItems.map((id, i) => {
            const o = options.find((opt) => opt.id === id);
            return `${i + 1}. ${truncate(o?.label ?? "Option")}`;
          });
          if (next.hasMore) lines.push(`${next.moreIndex}. More options`);
          return res.send(`CON Select your answer:\n${lines.join("\n")}`);
        }

        const idx = selection - 1;
        const voteId = pageItems[idx];
        if (!voteId || !session.selectedPollId) {
          return res.send("END Invalid selection. Please dial *777# again.");
        }
        try {
          const result = await caller.polls.submitResponse({
            pollId: `poll-${session.selectedPollId}`,
            voteId,
            selectedReasons: [],
            consentGiven: true,
            sessionToken: `ussd:${phoneNumber}:${sessionId}`,
            submissionChannel: "ussd",
          } as any);
          await updateSession(db, session.id, { currentStep: "done" });
          return res.send(`END Thank you! Your response has been recorded.\nReceipt: ${result.receiptId}`);
        } catch (err: any) {
          console.error("[ussd] submitResponse failed:", err?.message);
          return res.send("END Sorry, we could not record your response. Please dial *777# again.");
        }
      }

      return res.send("END Session expired. Please dial *777# again.");
    } catch (err) {
      console.error("[ussd] Unhandled error:", (err as Error).message);
      return res.send("END HAKI CIPE encountered an error. Please try again.");
    }
  });
}
