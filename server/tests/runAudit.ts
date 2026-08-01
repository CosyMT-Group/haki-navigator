import { validatePhase3Implementation } from "./validatePhase3";

async function main() {
  try {
    const res = await validatePhase3Implementation();
    console.log("[Audit Result]", JSON.stringify(res, null, 2));
    process.exit(0);
  } catch (err: any) {
    console.error("[Audit Error]", err);
    process.exit(1);
  }
}

main();
