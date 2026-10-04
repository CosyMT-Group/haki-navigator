import { getDb } from "../db";
import { emergencyContacts, taxonomyCategories } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedEmergencies(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedEmergencies] Seeding emergency categories & contacts...");

  // 1. Seed Taxonomy Categories for Emergencies
  const categories = [
    {
      slug: "emergency-accident",
      parentSlug: "emergencies",
      label: "Accident & Medical Response",
      description: "Road accidents, medical traumas, ambulance dispatch, and hospital emergency casualty.",
      icon: "Ambulance",
      colorToken: "red",
      sortOrder: 1,
      isPinned: true,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "I need an ambulance after a road accident",
    },
    {
      slug: "emergency-crime",
      parentSlug: "emergencies",
      label: "Crime & Police Intervention",
      description: "Robbery, assault, security threats, burglary, and immediate police assistance.",
      icon: "ShieldAlert",
      colorToken: "rose",
      sortOrder: 2,
      isPinned: true,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "How do I report an ongoing crime or robbery?",
    },
    {
      slug: "emergency-fire",
      parentSlug: "emergencies",
      label: "Fire & Building Safety",
      description: "Structure fires, industrial blazes, wild fires, gas leaks, and chemical hazards.",
      icon: "Flame",
      colorToken: "orange",
      sortOrder: 3,
      isPinned: true,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "What is the fire brigade emergency number in Nairobi?",
    },
    {
      slug: "emergency-domestic-violence",
      parentSlug: "emergencies",
      label: "Gender Violence & Domestic Safety",
      description: "Gender-based violence (GBV), domestic abuse, assault, and safe shelter assistance.",
      icon: "HeartHandshake",
      colorToken: "pink",
      sortOrder: 4,
      isPinned: true,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Where can I report gender-based violence confidentially?",
    },
    {
      slug: "emergency-missing-child",
      parentSlug: "emergencies",
      label: "Child Protection & Missing Children",
      description: "Lost children, child abuse, neglect, trafficking, and emergency child rescue.",
      icon: "UserX",
      colorToken: "purple",
      sortOrder: 5,
      isPinned: true,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Hotline for missing child in Kenya",
    },
    {
      slug: "emergency-flood",
      parentSlug: "emergencies",
      label: "Flood & Disaster Response",
      description: "Flash floods, heavy rain damage, landslide alerts, and disaster relief.",
      icon: "Waves",
      colorToken: "cyan",
      sortOrder: 6,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Emergency relief for flooded community",
    },
    {
      slug: "emergency-mental-health",
      parentSlug: "emergencies",
      label: "Mental Health Crisis & Suicide Prevention",
      description: "Psychological distress, crisis counseling, suicide prevention, and emotional support.",
      icon: "Brain",
      colorToken: "teal",
      sortOrder: 7,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Free mental health helpline Kenya",
    },
    {
      slug: "emergency-legal-aid",
      parentSlug: "emergencies",
      label: "Urgent Legal Protection",
      description: "Arbitrary arrest, unlawful detention, police harassment, and free legal aid.",
      icon: "Scale",
      colorToken: "amber",
      sortOrder: 8,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Free legal assistance for unlawful arrest",
    },
    // Added alongside the specialized guided-workflow widgets (Emergency
    // Architecture, this pass) -- these were previously only reachable via
    // client/src/pages/Emergency.tsx's ALL_EMERGENCY_CATEGORIES fallback
    // list, which the real DB-driven category set (this seed) shadows
    // entirely once non-empty. Genuinely distinct from the existing
    // "Fire & Building Safety" and "Flood & Disaster Response" categories
    // (not folded in), matching LEGACY_ID_MAP's already-prepared
    // "emergency-building-collapse" -> "building_collapse" mapping in
    // server/routers/emergency.ts, which existed with no seeded category
    // behind it until now.
    {
      slug: "emergency-building-collapse",
      parentSlug: "emergencies",
      label: "Building Collapse",
      description: "Structural collapse with people potentially trapped, requiring technical rescue and extraction.",
      icon: "Building2",
      colorToken: "stone",
      sortOrder: 9,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Building has collapsed, people are trapped",
    },
    {
      slug: "emergency-gas-leak",
      parentSlug: "emergencies",
      label: "Gas Leak",
      description: "Active or suspected gas leak posing an explosion or poisoning risk.",
      icon: "Zap",
      colorToken: "amber",
      sortOrder: 10,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "I can smell gas, what should I do",
    },
    {
      slug: "emergency-drowning",
      parentSlug: "emergencies",
      label: "Drowning",
      description: "A person has gone under water and needs rescue, or has just been pulled from water.",
      icon: "Waves",
      colorToken: "cyan",
      sortOrder: 11,
      isPinned: false,
      isActive: true,
      jurisdiction: "KE",
      journeyDomain: "emergency",
      exampleQuery: "Someone is drowning, what do I do",
    },
  ];

  for (const cat of categories) {
    const [existing] = await db
      .select()
      .from(taxonomyCategories)
      .where(eq(taxonomyCategories.slug, cat.slug))
      .limit(1);

    if (!existing) {
      await db.insert(taxonomyCategories).values(cat);
    }
  }

  // 2. Seed Emergency Contacts / Hotlines
  const contacts = [
    {
      name: "Kenya National Police Service",
      phone: "999",
      altPhone: "112",
      category: "crime",
      county: "All Counties",
      description: "Primary national police emergency response for active crime, threats, and security emergencies.",
      isActive: true,
    },
    {
      // SHA 922 Lifeline / National Ambulance Dispatch Centre -- launched
      // by President Ruto 2026-08-05 (confirmed via news coverage:
      // the-star.co.ke, dawan.africa, radio47.fm, nairobiwire.com,
      // switchtv.ke). Free on every network including with no airtime; a
      // dispatcher takes location + urgency, stays on the line, and sends
      // the nearest of 600+ accredited ambulances -- covers evacuation and
      // the first 24h of treatment regardless of SHA registration.
      name: "922 Ambulance Lifeline",
      phone: "922",
      altPhone: null,
      category: "medical",
      county: "All Counties",
      description: "National Ambulance Dispatch Centre -- free on every network, dispatches the nearest of 600+ accredited ambulances nationwide.",
      isActive: true,
    },
    {
      name: "Kenya Red Cross Emergency Hotline",
      phone: "1199",
      altPhone: "+254 703 037 000",
      category: "medical",
      county: "All Counties",
      description: "National emergency ambulance dispatch, disaster response, first aid, and search & rescue.",
      isActive: true,
    },
    {
      name: "Childline Kenya Protection Hotline",
      phone: "116",
      altPhone: "+254 722 116 116",
      category: "missing_child",
      county: "All Counties",
      description: "Free, confidential 24/7 hotline for reporting missing children, child abuse, and child rescue.",
      isActive: true,
    },
    {
      name: "National Gender Violence Helpline (Healthcare Assistance Kenya)",
      phone: "1195",
      altPhone: "+254 800 720 577",
      category: "domestic_violence",
      county: "All Counties",
      description: "Toll-free 24/7 support line for gender-based violence (GBV), crisis intervention, and medical shelter referral.",
      isActive: true,
    },
    {
      name: "National Legal Aid Service (NLAS)",
      phone: "0800 720 640",
      altPhone: "+254 20 2221662",
      category: "legal_aid",
      county: "All Counties",
      description: "Government agency providing free legal aid, advice, and representation to vulnerable persons.",
      isActive: true,
    },
    {
      name: "Nairobi County Fire & Rescue Services",
      phone: "020 2222181",
      altPhone: "+254 718 532 679",
      category: "fire",
      county: "Nairobi",
      description: "Nairobi City County primary fire response and building rescue emergency team.",
      isActive: true,
    },
    {
      // Fixed a real data-inconsistency bug: the Mental Health Crisis
      // widget's hint text and every CriticalQuestionToggle/call action in
      // Emergency.tsx already use "0800 723 253" (the real toll-free
      // Befrienders Kenya number) -- this seed row still had the old
      // non-free mobile number, so the Step-1 Contacts card for the exact
      // same org showed a different number than the widget above it.
      name: "Befrienders Kenya Mental Health Helpline",
      phone: "0800 723 253",
      altPhone: "+254 722 178 177",
      category: "mental_health",
      county: "All Counties",
      description: "Confidential emotional support, suicide prevention, and mental health counseling.",
      isActive: true,
    },
  ];

  for (const c of contacts) {
    try {
      const [existing] = await db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.name, c.name))
        .limit(1);

      if (!existing) {
        await db.insert(emergencyContacts).values(c);
      }
    } catch (e: any) {
      console.warn("[SeedEmergencies] Contact insert note:", e.message);
    }
  }

  console.log("[SeedEmergencies] Seeding completed.");
}
