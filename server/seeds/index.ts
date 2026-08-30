import { seedHumanIntents } from "./intents";
import { seedNotices } from "./notices";
import { seedEmergencies } from "./emergencies";
import { seedJourneys } from "./journeys";
import { seedOfficialForms } from "./officialForms";
import { seedCipe } from "./cipe";
import { seedPartners } from "./partners";
import { seedCkm } from "./ckm";
import { seedBusinesses } from "./businesses";
import { seedOrganizationSectorTaxonomy } from "./organizationSectorTaxonomy";
import { seedGovernmentStructure } from "./governmentStructure";
import { seedConstitution } from "./constitution";
import { seedSituations } from "./situations";
import { seedUserArchetypes } from "./userArchetypes";
import { seedEmergencyCapabilityPilot } from "./emergencyCapabilityPilot";

export async function runMasterSeed(overrideDb?: any) {
  console.log("[MasterSeed] Running complete database seed sequence...");
  try {
    await seedHumanIntents(overrideDb);
    await seedNotices(overrideDb);
    await seedEmergencies(overrideDb);
    await seedJourneys(overrideDb);
    await seedOfficialForms(overrideDb);
    await seedCipe(overrideDb);
    await seedPartners(overrideDb);
    await seedCkm(overrideDb);
    await seedBusinesses(overrideDb);
    await seedOrganizationSectorTaxonomy(overrideDb);
    await seedGovernmentStructure(overrideDb);
    await seedConstitution(overrideDb);
    await seedSituations(overrideDb);
    await seedUserArchetypes(overrideDb);
    await seedEmergencyCapabilityPilot(overrideDb);
    console.log("[MasterSeed] All seeds executed successfully.");
  } catch (error) {
    console.warn("[MasterSeed] Seed execution warning:", (error as Error).message);
  }
}

