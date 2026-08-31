import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";

async function main() {
  const publicCaller = appRouter.createCaller({ user: null, req: { protocol: "https", headers: {} } as any, res: {} as any });

  const [consultations, polls, notices] = await Promise.all([
    publicCaller.cipe.listConsultations({}),
    publicCaller.polls.listPolls({}),
    publicCaller.notices.getHomeNotices({ includeHistory: true }),
  ]);

  const classifyConsultation = (c: any) => {
    const text = `${c.category || ""} ${c.title || ""}`.toLowerCase();
    if (text.includes("survey")) return "surveys";
    if (text.includes("hearing") || text.includes("memorandum")) return "hearings";
    if (text.includes("petition")) return "petitions";
    if (text.includes("research") || text.includes("study")) return "research";
    return "consultations";
  };
  const cipeCounts: Record<string, number> = { polls: (polls as any[]).length };
  for (const c of consultations as any[]) {
    const cat = classifyConsultation(c);
    cipeCounts[cat] = (cipeCounts[cat] ?? 0) + 1;
  }
  console.log("=== CIPE / Public Participation counts ===");
  console.log(cipeCounts);

  const noticeCounts: Record<string, number> = {};
  for (const n of notices as any[]) {
    noticeCounts[n.boardCategory] = (noticeCounts[n.boardCategory] ?? 0) + 1;
  }
  console.log("\n=== Notices board counts ===");
  console.log(noticeCounts);

  console.log("\n=== Presidential poll check ===");
  const presPoll = (polls as any[]).find((p) => p.title.includes("2027 Presidential Race"));
  console.log(presPoll ? { title: presPoll.title, options: presPoll.options.map((o: any) => o.label) } : "NOT FOUND");

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
