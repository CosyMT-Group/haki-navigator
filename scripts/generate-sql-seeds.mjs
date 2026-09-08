import fs from "fs";
import { parse } from "csv-parse/sync";

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/--+/g, "-");
}

function escapeSql(str) {
  if (str === null || str === undefined) return "NULL";
  return "'" + str.toString().replace(/'/g, "''") + "'";
}

function generateStateCorpsSql() {
  console.log("Generating State Corps SQL...");
  const corps = fs.readFileSync("state_corps.txt", "utf-8").split("\n").filter(Boolean);
  let sql = "INSERT INTO ckm_organisations (slug, name, org_type, status, is_active, verification_status) VALUES\n";
  const rows = corps.map(name => {
    return `(${escapeSql(slugify(name))}, ${escapeSql(name)}, 'government', 'active', 1, 'verified')`;
  });
  sql += rows.join(",\n") + "\nON DUPLICATE KEY UPDATE is_active = 1;";
  fs.writeFileSync("drizzle/seed_state_corps.sql", sql);
}

function generateHealthFacilitiesSql() {
  console.log("Generating Health Facilities SQL...");
  const content = fs.readFileSync("archives/raw_data/healthcare_facilities.csv", "utf-8");
  const records = parse(content, { columns: true, skip_empty_lines: true });
  
  // Split into chunks of 1000 to avoid massive files
  const chunkSize = 1000;
  for (let i = 0; i < records.length; i += chunkSize) {
    const chunk = records.slice(i, i + chunkSize);
    let sql = "INSERT INTO ckm_locations (slug, name, location_type, address_city, address_county, lat, lng, metadata, is_active, verification_status) VALUES\n";
    const rows = chunk.map(r => {
      const metadata = JSON.stringify({
        type: r.Type,
        owner: r.Owner,
        subCounty: r.Sub_County,
        constituency: r.Constituen
      });
      return `(${escapeSql(slugify(r.Facility_N + "-" + r.OBJECTID))}, ${escapeSql(r.Facility_N)}, 'hospital', ${escapeSql(r.County || "Unknown")}, ${escapeSql(r.County)}, ${escapeSql(r.Latitude)}, ${escapeSql(r.Longitude)}, ${escapeSql(metadata)}, 1, 'unverified')`;
    });
    sql += rows.join(",\n") + "\nON DUPLICATE KEY UPDATE is_active = 1;";
    fs.writeFileSync(`drizzle/seed_health_facilities_${Math.floor(i/chunkSize) + 1}.sql`, sql);
  }
}

function generateSchoolsSql() {
  console.log("Generating Schools SQL...");
  const content = JSON.parse(fs.readFileSync("archives/raw_data/schools.json", "utf-8"));
  const features = content.features || [];
  
  const chunkSize = 1000;
  for (let i = 0; i < features.length; i += chunkSize) {
    const chunk = features.slice(i, i + chunkSize);
    let sql = "INSERT INTO ckm_locations (slug, name, location_type, address_city, address_county, lat, lng, metadata, is_active, verification_status) VALUES\n";
    const rows = chunk.map(f => {
      const p = f.properties;
      const metadata = JSON.stringify({
        level: p.LEVEL,
        status: p.Status,
        district: p.DISTRICT,
        zone: p.ZONE,
        ward: p.Ward
      });
      return `(${escapeSql(slugify(p.SCHOOL_NAM + "-" + p.CODE))}, ${escapeSql(p.SCHOOL_NAM)}, 'school', ${escapeSql(p.County || "Unknown")}, ${escapeSql(p.County)}, ${escapeSql(p.Y_Coord)}, ${escapeSql(p.X_Coord)}, ${escapeSql(metadata)}, 1, 'unverified')`;
    });
    sql += rows.join(",\n") + "\nON DUPLICATE KEY UPDATE is_active = 1;";
    fs.writeFileSync(`drizzle/seed_schools_${Math.floor(i/chunkSize) + 1}.sql`, sql);
  }
}

generateStateCorpsSql();
generateHealthFacilitiesSql();
generateSchoolsSql();
console.log("SQL generation complete!");
