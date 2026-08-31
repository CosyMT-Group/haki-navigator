import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";

async function main() {
  const adminCtx = { user: { id: 1, role: "admin", openId: "x", name: "a" }, req: { protocol: "https", headers: {}, cookies: {} }, res: { clearCookie: () => {}, cookie: () => {} } } as any;
  const caller = appRouter.createCaller(adminCtx);
  const all = await caller.advertisements.listAll();
  console.log("listAll count:", all.length);
  if (all[0]) {
    const payments = await caller.advertisements.listPayments({ advertisementId: all[0].id });
    console.log("payments for first ad:", payments.length);
  }
  process.exit(0);
}
main().catch((e) => { console.error("FAILED", e); process.exit(1); });
