import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const scriptsDir = "scripts";
const files = fs.readdirSync(scriptsDir)
  .filter(f => f.startsWith("seed-") && f.endsWith(".mjs") && f !== "seed-all.mjs")
  .sort();

console.log(`Found ${files.length} seed scripts. Starting population...`);

for (const file of files) {
  console.log(`Running ${file}...`);
  try {
    execSync(`node ${path.join(scriptsDir, file)}`, { stdio: "inherit" });
  } catch (error) {
    console.error(`Failed to run ${file}: ${error.message}`);
  }
}

console.log("All seeds completed.");
