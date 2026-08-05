import { Pool } from "pg";

export async function autoMigrateDatabase(pool: Pool) {
  console.log("[AutoMigrate] Running schema migrations check...");
  
  // List of columns to ensure on business_profiles
  const businessProfilesAdditions = [
    `ADD COLUMN IF NOT EXISTS "logoUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "industry" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "subcategory" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "county" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "town" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "physicalAddress" text`,
    `ADD COLUMN IF NOT EXISTS "googleMapsUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "yearEstablished" integer`,
    `ADD COLUMN IF NOT EXISTS "ownership" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "companySize" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "registrationStatus" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "verificationStatus" varchar(64) DEFAULT 'unverified'`,
    `ADD COLUMN IF NOT EXISTS "socialLinks" json`,
    `ADD COLUMN IF NOT EXISTS "servicesOffered" json`,
    `ADD COLUMN IF NOT EXISTS "productsOffered" json`,
    `ADD COLUMN IF NOT EXISTS "brandsCarried" json`,
    `ADD COLUMN IF NOT EXISTS "specializations" json`,
    `ADD COLUMN IF NOT EXISTS "pricingInfo" text`,
    `ADD COLUMN IF NOT EXISTS "deliveryOptions" json`,
    `ADD COLUMN IF NOT EXISTS "paymentMethods" json`,
    `ADD COLUMN IF NOT EXISTS "languagesSpoken" json`,
    `ADD COLUMN IF NOT EXISTS "headquarters" text`,
    `ADD COLUMN IF NOT EXISTS "branchLocations" json`,
    `ADD COLUMN IF NOT EXISTS "serviceCoverageAreas" json`,
    `ADD COLUMN IF NOT EXISTS "licenses" json`,
    `ADD COLUMN IF NOT EXISTS "certifications" json`,
    `ADD COLUMN IF NOT EXISTS "accreditations" json`,
    `ADD COLUMN IF NOT EXISTS "awards" json`,
    `ADD COLUMN IF NOT EXISTS "memberships" json`,
    `ADD COLUMN IF NOT EXISTS "coverImageUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "primaryColor" varchar(32) DEFAULT '#0f172a'`,
    `ADD COLUMN IF NOT EXISTS "secondaryColor" varchar(32) DEFAULT '#1e293b'`,
    `ADD COLUMN IF NOT EXISTS "accentColor" varchar(32) DEFAULT '#f59e0b'`,
    `ADD COLUMN IF NOT EXISTS "acronym" varchar(64)`,
    `ADD COLUMN IF NOT EXISTS "alternativeNames" json`,
    `ADD COLUMN IF NOT EXISTS "missionVision" text`,
    `ADD COLUMN IF NOT EXISTS "organizationType" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "legalStatus" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "country" varchar(128) DEFAULT 'Kenya'`,
    `ADD COLUMN IF NOT EXISTS "region" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "solutionsOffered" json`,
    `ADD COLUMN IF NOT EXISTS "industriesServed" json`,
    `ADD COLUMN IF NOT EXISTS "customerGroupsServed" json`,
    `ADD COLUMN IF NOT EXISTS "appointmentRequirements" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "responseChannels" json`,
    `ADD COLUMN IF NOT EXISTS "digitalChannels" json`,
    `ADD COLUMN IF NOT EXISTS "officialWebsiteVerification" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "complianceInfo" text`,
    `ADD COLUMN IF NOT EXISTS "trustBadges" json`,
    `ADD COLUMN IF NOT EXISTS "cxMetrics" json`,
    `ADD COLUMN IF NOT EXISTS "performanceMetrics" json`,
    `ADD COLUMN IF NOT EXISTS "relationships" json`,
    `ADD COLUMN IF NOT EXISTS "industryPosition" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "marketsServed" json`,
    `ADD COLUMN IF NOT EXISTS "distributionNetwork" text`,
    `ADD COLUMN IF NOT EXISTS "exportMarkets" json`,
    `ADD COLUMN IF NOT EXISTS "procurementEligibility" text`,
    `ADD COLUMN IF NOT EXISTS "faqs" json`,
    `ADD COLUMN IF NOT EXISTS "rating" real DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "reviewCount" integer DEFAULT 0`
  ];

  try {
    for (const statement of businessProfilesAdditions) {
      await pool.query(`ALTER TABLE IF EXISTS "business_profiles" ${statement};`);
    }
    console.log("[AutoMigrate] business_profiles columns verified successfully.");
  } catch (err: any) {
    console.warn("[AutoMigrate] Column migration warning:", err?.message || err);
  }
}
