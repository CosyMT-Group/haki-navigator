import { createRequire } from "module";
const require = createRequire(import.meta.url);
import fs from "fs";
import { parse } from "csv-parse/sync";

const { db } = await import("../server/db.ts");
const { ckmOrganisations, ckmLocations } = await import("../drizzle/schema.ts");

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-");
}

async function seedStateCorps() {
  console.log("Seeding State Corporations...");
  const corps = fs.readFileSync("state_corps.txt", "utf-8").split("\n").filter(Boolean);
  const values = corps.map(name => ({
    slug: slugify(name),
    name: name,
    orgType: "government",
    status: "active",
    isActive: true,
    verificationStatus: "verified",
  }));
  
  // Bulk insert in chunks
  const chunkSize = 50;
  for (let i = 0; i < values.length; i += chunkSize) {
    const chunk = values.slice(i, i + chunkSize);
    await db.insert(ckmOrganisations).values(chunk).onDuplicateKeyUpdate({ set: { isActive: true } });
  }
  console.log(`✓ Seeded ${values.length} State Corporations`);
}

async function seedHealthFacilities() {
  console.log("Seeding Health Facilities (KMHFL)...");
  const content = fs.readFileSync("healthcare_facilities.csv", "utf-8");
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
}

async function seedSchools() {
  console.log("Seeding Schools (NEMIS)...");
  const content = JSON.parse(fs.readFileSync("schools.json", "utf-8"));
  const features = content.features || [];
  
  const values = features.map(f => {
    const p = f.properties;
    return {
      slug: slugify(`${p.SCHOOL_NAM}-${p.CODE}`),
      name: p.SCHOOL_NAM,
      locationType: "school",
      addressCity: p.County || "Unknown",
      addressCounty: p.County,
      lat: p.Y_Coord ? p.Y_Coord.toString() : null,
      lng: p.X_Coord ? p.X_Coord.toString() : null,
      metadata: {
        level: p.LEVEL,
        status: p.Status,
        district: p.DISTRICT,
        zone: p.ZONE,
        ward: p.Ward
      },
      isActive: true,
      verificationStatus: "unverified",
    };
  });

  const chunkSize = 100;
  for (let i = 0; i < values.length; i += chunkSize) {
    const chunk = values.slice(i, i + chunkSize);
    await db.insert(ckmLocations).values(chunk).onDuplicateKeyUpdate({ set: { isActive: true } });
    if (i % 1000 === 0) console.log(`  Processed ${i} schools...`);
  }
  console.log(`✓ Seeded ${values.length} Schools`);
}

async function main() {
  try {
    await seedStateCorps();
    await seedHealthFacilities();
    await seedSchools();
    console.log("Master data seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

main();
