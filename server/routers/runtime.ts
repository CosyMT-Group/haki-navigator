import { publicProcedure, router } from "../_core/trpc";
import { resolveDatabaseRuntimeStatus } from "../db";

/**
 * Exposes only operational state needed for an honest client fallback notice.
 * It deliberately excludes connection URLs, credentials, schema, and data.
 */
export const runtimeRouter = router({
  databaseStatus: publicProcedure.query(async () => resolveDatabaseRuntimeStatus()),
});
