import { getDb } from "../server/db";
import { taxonomyCategories } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

const COLOR = {
  blue: "blue",
  purple: "purple",
  rose: "rose",
  red: "red",
  indigo: "indigo",
  emerald: "emerald",
  amber: "amber",
  teal: "teal",
  orange: "orange",
  cyan: "cyan",
  green: "green",
  pink: "pink",
  lime: "lime",
  sky: "sky",
  violet: "violet",
  slate: "slate",
};

export const EMERGENCY_TAXONOMY = [
  // Top-level
  {
    slug: "emergencies",
    parentSlug: null,
    label: "Emergencies",
    description: "Accidents, fire, floods, missing persons, and emergency contacts",
    icon: "siren",
    colorToken: COLOR.red,
    sortOrder: 40,
    isPinned: true,
    exampleQuery: "This is an emergency",
    journeyDomain: null,
  },
  // Children of emergencies
  {
    slug: "emergency-accident",
    parentSlug: "emergencies",
    label: "Accident",
    description: "Road accidents, traffic collisions, and transport emergencies",
    icon: "car-crash",
    colorToken: COLOR.red,
    sortOrder: 10,
    isPinned: true,
    exampleQuery: "There has been a road traffic accident",
    journeyDomain: "transport",
  },
  {
    slug: "emergency-medical",
    parentSlug: "emergencies",
    label: "Medical Emergency",
    description: "Severe illness, sudden injury, heart attack, or urgent hospital care",
    icon: "heart",
    colorToken: COLOR.rose,
    sortOrder: 20,
    isPinned: true,
    exampleQuery: "I need urgent medical attention or ambulance",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergency-road-breakdown",
    parentSlug: "emergencies",
    label: "Road Breakdown",
    description: "Vehicle mechanical breakdown, towing, and highway assistance",
    icon: "wrench",
    colorToken: COLOR.orange,
    sortOrder: 30,
    isPinned: false,
    exampleQuery: "My vehicle has broken down on the road",
    journeyDomain: "transport",
  },
  {
    slug: "emergency-fire",
    parentSlug: "emergencies",
    label: "Fire",
    description: "Structural fire, wildfire, gas explosion, or burning premises",
    icon: "flame",
    colorToken: COLOR.orange,
    sortOrder: 40,
    isPinned: true,
    exampleQuery: "There is a fire emergency in my building or area",
    journeyDomain: null,
  },
  {
    slug: "emergency-flood",
    parentSlug: "emergencies",
    label: "Flood",
    description: "Flash floods, heavy submergence, river overflow, or stranded in water",
    icon: "waves",
    colorToken: COLOR.blue,
    sortOrder: 50,
    isPinned: true,
    exampleQuery: "My location is flooded and I need rescue",
    journeyDomain: null,
  },
  {
    slug: "emergency-natural-disaster",
    parentSlug: "emergencies",
    label: "Natural Disaster",
    description: "Earthquakes, landslides, severe weather, or drought crises",
    icon: "cloud",
    colorToken: COLOR.slate,
    sortOrder: 60,
    isPinned: false,
    exampleQuery: "Landslide or severe natural disaster response required",
    journeyDomain: null,
  },
  {
    slug: "emergency-building-collapse",
    parentSlug: "emergencies",
    label: "Building Collapse",
    description: "Structural collapse, trapped under rubble, or unsafe building",
    icon: "building-2",
    colorToken: COLOR.slate,
    sortOrder: 70,
    isPinned: false,
    exampleQuery: "A building has collapsed and people are trapped",
    journeyDomain: "housing",
  },
  {
    slug: "emergency-crime",
    parentSlug: "emergencies",
    label: "Crime & Security",
    description: "Robbery, burglary, active threat, assault, or theft in progress",
    icon: "shield",
    colorToken: COLOR.purple,
    sortOrder: 80,
    isPinned: true,
    exampleQuery: "I am reporting an active crime or robbery",
    journeyDomain: "legal",
  },
  {
    slug: "emergency-domestic-violence",
    parentSlug: "emergencies",
    label: "Domestic Violence & GBV",
    description: "Gender-based violence, domestic abuse, sexual assault, or intimate partner violence",
    icon: "home",
    colorToken: COLOR.pink,
    sortOrder: 90,
    isPinned: true,
    exampleQuery: "I am experiencing domestic violence or gender-based violence",
    journeyDomain: "legal",
  },
  {
    slug: "emergency-animal-attack",
    parentSlug: "emergencies",
    label: "Animal Attack & Bites",
    description: "Snake bites, dog bites, wildlife human conflicts, or rabies risk",
    icon: "alert-triangle",
    colorToken: COLOR.amber,
    sortOrder: 100,
    isPinned: false,
    exampleQuery: "Someone was bitten by a snake or attacked by an animal",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergency-missing-child",
    parentSlug: "emergencies",
    label: "Missing Child",
    description: "Lost or abducted child, urgent missing child alert",
    icon: "baby",
    colorToken: COLOR.teal,
    sortOrder: 110,
    isPinned: true,
    exampleQuery: "A child is missing or abducted",
    journeyDomain: "social",
  },
  {
    slug: "emergency-missing-person",
    parentSlug: "emergencies",
    label: "Missing Person",
    description: "Adult missing person, sudden disappearance, or lost relative",
    icon: "user-search",
    colorToken: COLOR.cyan,
    sortOrder: 120,
    isPinned: false,
    exampleQuery: "An adult family member is missing",
    journeyDomain: "social",
  },
  {
    slug: "emergency-mental-health",
    parentSlug: "emergencies",
    label: "Mental Health Crisis",
    description: "Severe distress, suicide intervention, self-harm risk, or psychological breakdown",
    icon: "brain",
    colorToken: COLOR.violet,
    sortOrder: 130,
    isPinned: true,
    exampleQuery: "I need immediate suicide crisis support or mental health help",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergency-utility",
    parentSlug: "emergencies",
    label: "Utility Emergency",
    description: "Live wire, gas leak, power blackout, transformer fire, or grid fault",
    icon: "zap",
    colorToken: COLOR.amber,
    sortOrder: 140,
    isPinned: false,
    exampleQuery: "Electrical live wire hazard or power grid emergency",
    journeyDomain: null,
  },
  {
    slug: "emergency-water",
    parentSlug: "emergencies",
    label: "Water Emergency",
    description: "Major water burst, severe water contamination, or flood risk",
    icon: "droplets",
    colorToken: COLOR.sky,
    sortOrder: 150,
    isPinned: false,
    exampleQuery: "Major water main burst or severe contamination",
    journeyDomain: null,
  },
  {
    slug: "emergency-poisoning",
    parentSlug: "emergencies",
    label: "Poisoning",
    description: "Chemical ingestion, food poisoning, toxic exposure, or overdose",
    icon: "skull",
    colorToken: COLOR.red,
    sortOrder: 160,
    isPinned: true,
    exampleQuery: "Someone has swallowed poison or toxic chemicals",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergency-civil-unrest",
    parentSlug: "emergencies",
    label: "Civil Unrest & Riots",
    description: "Demonstrations, mob violence, riots, or public disorder",
    icon: "users",
    colorToken: COLOR.slate,
    sortOrder: 170,
    isPinned: false,
    exampleQuery: "Civil unrest or public disorder emergency nearby",
    journeyDomain: null,
  },
  {
    slug: "emergency-contacts",
    parentSlug: "emergencies",
    label: "Emergency Contacts",
    description: "Directory of toll-free emergency hotlines and crisis helplines",
    icon: "phone",
    colorToken: COLOR.red,
    sortOrder: 180,
    isPinned: true,
    exampleQuery: "National emergency contact numbers and hotlines",
    journeyDomain: null,
  },
  {
    slug: "emergency-first-aid",
    parentSlug: "emergencies",
    label: "First Aid Guides",
    description: "Step-by-step first aid protocols and emergency life saving actions",
    icon: "heart-pulse",
    colorToken: COLOR.rose,
    sortOrder: 190,
    isPinned: true,
    exampleQuery: "First aid guide and life support steps",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergency-other",
    parentSlug: "emergencies",
    label: "Other Emergency",
    description: "General emergency or unclassified crisis situation requiring assistance",
    icon: "help-circle",
    colorToken: COLOR.slate,
    sortOrder: 200,
    isPinned: false,
    exampleQuery: "Unclassified emergency requiring urgent help",
    journeyDomain: null,
  },
];

export async function seedTaxonomyPg() {
  const db = await getDb();
  if (!db) {
    console.error("Database connection unavailable for taxonomy seeding.");
    return;
  }

  // Fix PostgreSQL sequence
  try {
    await db.execute(
      sql`SELECT setval('taxonomy_categories_id_seq', COALESCE((SELECT MAX(id) FROM taxonomy_categories), 0) + 1, false);`
    );
  } catch (seqErr) {
    console.warn("Sequence adjustment skipped or failed:", seqErr);
  }

  console.log(`Seeding ${EMERGENCY_TAXONOMY.length} emergency taxonomy categories...`);

  for (const cat of EMERGENCY_TAXONOMY) {
    const [existing] = await db
      .select()
      .from(taxonomyCategories)
      .where(eq(taxonomyCategories.slug, cat.slug))
      .limit(1);

    if (existing) {
      await db
        .update(taxonomyCategories)
        .set({
          parentSlug: cat.parentSlug,
          label: cat.label,
          description: cat.description,
          icon: cat.icon,
          colorToken: cat.colorToken,
          sortOrder: cat.sortOrder,
          isPinned: cat.isPinned,
          isActive: true,
          exampleQuery: cat.exampleQuery,
          journeyDomain: cat.journeyDomain,
          updatedAt: new Date(),
        })
        .where(eq(taxonomyCategories.slug, cat.slug));
    } else {
      await db.insert(taxonomyCategories).values({
        slug: cat.slug,
        parentSlug: cat.parentSlug,
        jurisdiction: "KE",
        label: cat.label,
        description: cat.description,
        icon: cat.icon,
        colorToken: cat.colorToken,
        sortOrder: cat.sortOrder,
        isPinned: cat.isPinned,
        isActive: true,
        exampleQuery: cat.exampleQuery,
        journeyDomain: cat.journeyDomain,
      });
    }
  }

  console.log("✓ Emergency taxonomy categories seeded successfully into PostgreSQL.");
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("seed-taxonomy-pg")) {
  seedTaxonomyPg().then(() => process.exit(0)).catch((err) => {
    console.error("Error seeding taxonomy:", err);
    process.exit(1);
  });
}
