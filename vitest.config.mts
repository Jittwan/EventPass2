import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// `.mts` so the config loads as ESM. Path alias is set manually (instead of
// vite-tsconfig-paths, which is ESM-only and fails the CJS config bundler).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
  },
});
