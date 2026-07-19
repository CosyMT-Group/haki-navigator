import fs from "fs";
const { db } = await import("../server/db.ts");
const { ckmLocations } = await import("../drizzle/schema.ts");

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/--+/g, "-");
}

async function main() {
  console.log("Seeding Schools (NEMIS)...");
  try {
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
    process.exit(0);
  } catch (error) {
    console.error("Seeding Schools failed:", error);
    process.exit(1);
  }
}

main();
