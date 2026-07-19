import { execSync } from "child_process";

const scripts = [
  "scripts/seed-taxonomy.mjs",
  "scripts/seed-ckm-kenya.mjs",
  "scripts/seed-state-corps.mjs",
  "scripts/seed-health-facilities.mjs",
  "scripts/seed-schools.mjs",
  "scripts/seed-emergency-rules.mjs",
  "scripts/seed-notices.ts"
];

console.log("Starting full database seeding...");

for (const script of scripts) {
  console.log(`\nRunning ${script}...`);
  try {
    if (script.endsWith(".ts")) {
      execSync(`pnpm tsx ${script}`, { stdio: "inherit" });
    } else {
      execSync(`node ${script}`, { stdio: "inherit" });
    }
    console.log(`✓ ${script} completed`);
  } catch (error) {
    console.error(`✗ Error running ${script}. Continuing with next script...`);
  }
}

console.log("\nAll seeding operations completed!");
