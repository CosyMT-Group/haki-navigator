import { seedHumanIntents } from "./intents";
import { seedNotices } from "./notices";
import { seedEmergencies } from "./emergencies";
import { seedJourneys } from "./journeys";
import { seedCipe } from "./cipe";
import { seedPartners } from "./partners";
import { seedCkm } from "./ckm";
import { seedBusinesses } from "./businesses";
import { seedConstitution } from "./constitution";
import { seedSituations } from "./situations";
import { seedPolls } from "./polls";
import { seedParticipation } from "./participation";

export async function runMasterSeed(overrideDb?: any) {
  console.log("[MasterSeed] Running complete database seed sequence...");
  try {
    await seedHumanIntents(overrideDb);
    await seedNotices(overrideDb);
    await seedEmergencies(overrideDb);
    await seedJourneys(overrideDb);
    await seedCipe(overrideDb);
    await seedPartners(overrideDb);
    await seedCkm(overrideDb);
    await seedBusinesses(overrideDb);
    await seedConstitution(overrideDb);
    await seedSituations(overrideDb);
    await seedPolls(overrideDb);
    await seedParticipation(overrideDb);
    console.log("[MasterSeed] All seeds executed successfully.");
  } catch (error) {
    console.warn("[MasterSeed] Seed execution warning:", (error as Error).message);
  }
}

