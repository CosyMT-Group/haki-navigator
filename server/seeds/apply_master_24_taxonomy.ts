import { getDb } from "../db";
import { organizationSectorTaxonomy } from "../../drizzle/schema";
import { eq, isNull } from "drizzle-orm";

async function main() {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");

    const desired = [
        { slug: "government-public-sector", label: "Government & Public Sector", sortOrder: 1 },
        { slug: "finance-capital", label: "Finance & Capital", sortOrder: 2 },
        { slug: "agriculture-food-systems", label: "Agriculture & Food Systems", sortOrder: 3 },
        { slug: "manufacturing-industry", label: "Manufacturing & Industry", sortOrder: 4 },
        { slug: "trade-commerce", label: "Trade & Commerce", sortOrder: 5 },
        { slug: "technology-digital-economy", label: "Technology & Digital Economy", sortOrder: 6 },
        { slug: "energy-utilities", label: "Energy & Utilities", sortOrder: 7 },
        { slug: "construction-built-environment", label: "Construction & Built Environment", sortOrder: 8 },
        { slug: "land-housing-real-estate", label: "Land, Housing & Real Estate", sortOrder: 9 },
        { slug: "transport-logistics", label: "Transport & Logistics", sortOrder: 10 },
        { slug: "healthcare-life-sciences", label: "Healthcare & Life Sciences", sortOrder: 11 },
        { slug: "education-knowledge", label: "Education & Knowledge", sortOrder: 12 },
        { slug: "tourism-hospitality-travel", label: "Tourism, Hospitality & Travel", sortOrder: 13 },
        { slug: "media-creative-economy", label: "Media & Creative Economy", sortOrder: 14 },
        { slug: "professional-business-services", label: "Professional & Business Services", sortOrder: 15 },
        { slug: "mining-natural-resources", label: "Mining & Natural Resources", sortOrder: 16 },
        { slug: "environment-climate", label: "Environment & Climate", sortOrder: 17 },
        { slug: "science-research-innovation", label: "Science, Research & Innovation", sortOrder: 18 },
        { slug: "labour-employment", label: "Labour & Employment", sortOrder: 19 },
        { slug: "justice-security-emergency", label: "Justice, Security & Emergency Services", sortOrder: 20 },
        { slug: "social-community-development", label: "Social & Community Development", sortOrder: 21 },
        { slug: "sports-recreation", label: "Sports & Recreation", sortOrder: 22 },
        { slug: "business-associations-representation", label: "Business Associations & Economic Representation", sortOrder: 23 },
        { slug: "international-diplomatic", label: "International & Diplomatic Ecosystem", sortOrder: 24 },
    ];

    console.log("Applying master 24 taxonomy: ensuring top-level ecosystems...");

    for (const node of desired) {
        const now = new Date();
        const existing = await db.select().from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, node.slug)).limit(1).then((r: any[]) => r[0]);
        if (existing) {
            await db.update(organizationSectorTaxonomy).set({ label: node.label, sortOrder: node.sortOrder, isActive: true, parentSlug: null, updatedAt: now }).where(eq(organizationSectorTaxonomy.id, existing.id));
            console.log(`Updated ${node.slug}`);
        } else {
            await db.insert(organizationSectorTaxonomy).values({ slug: node.slug, label: node.label, description: null, parentSlug: null, isActive: true, sortOrder: node.sortOrder });
            console.log(`Inserted ${node.slug}`);
        }
    }

    // Deactivate other existing top-level nodes not in desired list
    const desiredSlugs = desired.map((d) => d.slug);
    const others = await db.select().from(organizationSectorTaxonomy).where(isNull(organizationSectorTaxonomy.parentSlug)).then((r: any[]) => r);
    for (const o of others) {
        if (!desiredSlugs.includes(o.slug)) {
            await db.update(organizationSectorTaxonomy).set({ isActive: false }).where(eq(organizationSectorTaxonomy.id, o.id));
            console.log(`Deactivated top-level node ${o.slug}`);
        }
    }

    console.log("Master 24 taxonomy applied.");
}

if (typeof (import.meta as any).main !== "undefined" ? (import.meta as any).main : false) {
    main().catch((err) => { console.error(err); process.exit(1); });
}

export default main;
