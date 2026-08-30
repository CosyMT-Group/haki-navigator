/**
 * STALE/NON-FUNCTIONAL (found during the Canonical Organization Architecture
 * write-path audit): uses `.onDuplicateKeyUpdate(...)`, a MySQL-only Drizzle
 * API not available on this project's Postgres/PGlite query builder -- this
 * script throws at the first insert if ever run. Kept on disk for historical
 * reference only, per this project's convention of marking superseded work
 * rather than deleting it -- do not run this script.
 */
import fs from "fs";
const { db } = await import("../server/db.ts");
const { ckmOrganisations } = await import("../drizzle/schema.ts");

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/--+/g, "-");
}

async function main() {
  console.log("Seeding State Corporations...");
  try {
    const corps = fs.readFileSync("state_corps.txt", "utf-8").split("\n").filter(Boolean);
    const values = corps.map(name => ({
      slug: slugify(name),
      name: name,
      orgType: "government",
      status: "active",
      isActive: true,
      verificationStatus: "verified",
    }));
    
    const chunkSize = 50;
    for (let i = 0; i < values.length; i += chunkSize) {
      const chunk = values.slice(i, i + chunkSize);
      await db.insert(ckmOrganisations).values(chunk).onDuplicateKeyUpdate({ set: { isActive: true } });
    }
    console.log(`✓ Seeded ${values.length} State Corporations`);
    process.exit(0);
  } catch (error) {
    console.error("Seeding State Corporations failed:", error);
    process.exit(1);
  }
}

main();
