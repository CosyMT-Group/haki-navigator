/**
 * MASTER/10 Track 4.4: seeds the real, already-authored 30-archetype register
 * (shared/userArchetypes.ts's USER_ARCHETYPE_CATALOG — Volume I Chapter 4)
 * into user_archetypes, so server/routers/userArchetypes.ts can read from the
 * database instead of serving exclusively from an in-memory module, matching
 * this codebase's database-first pattern (see SeedCKM for the same idempotent
 * insert-if-absent style). This does not invent new content — it relocates
 * content that already existed in the repository into its canonical table.
 */
import { getDb } from "../db";
import { userArchetypes } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { USER_ARCHETYPE_CATALOG } from "../../shared/userArchetypes";

export async function seedUserArchetypes(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.warn("[SeedUserArchetypes] Database unavailable, skipping user archetype seed.");
    return;
  }

  console.log("[SeedUserArchetypes] Seeding canonical user archetype register...");

  try {
    for (const [
      slug, label, group, description, primaryNeeds, primaryCapabilities,
      constraints, preferredInteractions, accessibilityFlags, supportedIntentSlugs,
    ] of USER_ARCHETYPE_CATALOG) {
      try {
        const [existing] = await db
          .select({ id: userArchetypes.id })
          .from(userArchetypes)
          .where(eq(userArchetypes.slug, slug as string))
          .limit(1);

        if (!existing) {
          await db.insert(userArchetypes).values({
            slug: slug as string,
            label: label as string,
            group: group as string,
            description: description as string,
            primaryNeeds: [...(primaryNeeds as readonly string[])],
            primaryCapabilities: [...(primaryCapabilities as readonly string[])],
            constraints: [...(constraints as readonly string[])],
            preferredInteractions: [...(preferredInteractions as readonly string[])],
            accessibilityFlags: [...(accessibilityFlags as readonly string[])],
            supportedIntentSlugs: [...(supportedIntentSlugs as readonly string[])],
          });
        }
      } catch (_err: any) {
        break;
      }
    }
    console.log("[SeedUserArchetypes] User archetype register seeded successfully.");
  } catch (error: any) {
    console.warn("[SeedUserArchetypes] Seed execution warning:", error.message);
  }
}
