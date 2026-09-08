/**
 * STALE/NON-FUNCTIONAL (found during the Canonical Organization Architecture
 * write-path audit): uses `.onDuplicateKeyUpdate(...)`, a MySQL-only Drizzle
 * API not available on this project's Postgres/PGlite query builder -- this
 * script throws at the first insert if ever run. Kept on disk for historical
 * reference only, per this project's convention of marking superseded work
 * rather than deleting it -- do not run this script.
 */
import fs from "fs";
import { parse } from "csv-parse/sync";
const { db } = await import("../server/db.ts");
const { ckmLocations } = await import("../drizzle/schema.ts");

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/--+/g, "-");
}

async function main() {
  console.log("Seeding Health Facilities (KMHFL)...");
  try {
    const content = fs.readFileSync("archives/raw_data/healthcare_facilities.csv", "utf-8");
    const records = parse(content, { columns: true, skip_empty_lines: true });
    
    const values = records.map(r => ({
      slug: slugify(`${r.Facility_N}-${r.OBJECTID}`),
      name: r.Facility_N,
      locationType: "hospital",
      addressCity: r.County || "Unknown",
      addressCounty: r.County,
      lat: r.Latitude ? r.Latitude.toString() : null,
      lng: r.Longitude ? r.Longitude.toString() : null,
      metadata: {
        type: r.Type,
        owner: r.Owner,
        subCounty: r.Sub_County,
        constituency: r.Constituen
      },
      isActive: true,
      verificationStatus: "unverified",
    }));

    const chunkSize = 100;
    for (let i = 0; i < values.length; i += chunkSize) {
      const chunk = values.slice(i, i + chunkSize);
      await db.insert(ckmLocations).values(chunk).onDuplicateKeyUpdate({ set: { isActive: true } });
      if (i % 1000 === 0) console.log(`  Processed ${i} facilities...`);
    }
    console.log(`✓ Seeded ${values.length} Health Facilities`);
    process.exit(0);
  } catch (error) {
    console.error("Seeding Health Facilities failed:", error);
    process.exit(1);
  }
}

main();
