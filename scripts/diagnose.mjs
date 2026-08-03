import "dotenv/config";
import { getDb } from "../server/db.js";
import { users } from "../drizzle/schema.js";

async function diagnose() {
  console.log("=== Haki Navigator Diagnostic ===");
  
  console.log("\n1. Environment Variables:");
  const vars = [
    "DATABASE_URL",
    "JWT_SECRET",
    "VITE_APP_ID",
    "VITE_OAUTH_PORTAL_URL",
    "OWNER_OPEN_ID",
    "NODE_ENV"
  ];
  
  vars.forEach(v => {
    const val = process.env[v];
    if (val) {
      console.log(`[OK] \${v} is set (length: \${val.length})`);
      if (v === "VITE_OAUTH_PORTAL_URL" && val.startsWith('%')) {
        console.log(`[!!] \${v} appears to be a placeholder: \${val}`);
      }
    } else {
      console.log(`[MISSING] \${v} is NOT set`);
    }
  });

  console.log("\n2. Database Connection:");
  try {
    const db = await getDb();
    if (!db) {
      console.log("[FAIL] Database instance is null (check DATABASE_URL)");
    } else {
      // Test query
      const result = await db.select().from(users).limit(1);
      console.log(`[OK] Connected to database. Found \${result.length} users.`);
    }
  } catch (error) {
    console.log(`[FAIL] Database error: \${error.message}`);
  }

  console.log("\n3. OAuth Configuration:");
  const portalUrl = process.env.VITE_OAUTH_PORTAL_URL;
  if (portalUrl) {
    try {
      const url = new URL(portalUrl);
      console.log(`[OK] OAUTH Portal URL is valid: \${url.origin}`);
    } catch (e) {
      console.log(`[FAIL] OAUTH Portal URL is invalid: \${portalUrl}`);
    }
  }

  console.log("\n=== Diagnostic Complete ===");
  process.exit(0);
}

diagnose().catch(err => {
  console.error(err);
  process.exit(1);
});
