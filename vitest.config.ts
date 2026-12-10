import { defineConfig } from "vitest/config";
import path from "path";

const templateRoot = path.resolve(import.meta.dirname);

export default defineConfig({
  root: templateRoot,
  resolve: {
    alias: {
      "@": path.resolve(templateRoot, "client", "src"),
      "@shared": path.resolve(templateRoot, "shared"),
      "@assets": path.resolve(templateRoot, "attached_assets"),
    },
  },
  test: {
    environment: "node",
    include: ["server/**/*.test.ts", "server/**/*.spec.ts"],
    testTimeout: 45_000,
    env: {
      HAKI_TEST_MODE: "true",
      // Deterministic test-only values. Never use these outside Vitest.
      SESSION_SECRET: "haki-vitest-only-session-secret-32-bytes-minimum",
      VITE_APP_ID: "haki-navigator-vitest",
    },
  },
});
