import { getDb } from "../server/db";
import { readFileSync } from "fs";
import { resolve } from "path";

async function main() {
  const db = await getDb();
  if (!db) { console.log("NO_DB"); return; }

  const sqlFile = resolve(process.cwd(), "drizzle/migrations/0000_last_clea.sql");
  const sql = readFileSync(sqlFile, "utf8");

  // Drizzle migrations use "--> statement-breakpoint" as separator
  const stmts = sql
    .split("--> statement-breakpoint")
    .map(s => s.trim())
    .filter(s => s.length > 0);

  console.log(`Applying ${stmts.length} statements...`);
  let ok = 0, skip = 0, err = 0;

  for (const stmt of stmts) {
    if (!stmt) continue;
    try {
      await (db as any).execute(stmt);
      ok++;
    } catch(e: any) {
      const msg = e.message ?? "";
      if (msg.includes("already exists") || msg.includes("duplicate")) {
        skip++;
      } else {
        console.log(`ERR [${stmt.slice(0,60).replace(/\n/g," ")}]: ${msg.slice(0,80)}`);
        err++;
      }
    }
  }
  console.log(`Done — OK:${ok} SKIP:${skip} ERR:${err}`);
}

main().then(() => process.exit(0)).catch(e => { console.error(e.message); process.exit(1); });
