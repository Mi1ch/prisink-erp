import path from "node:path";
import { defineConfig } from "vitest/config";
import { TEST_APP_URL, TEST_OWNER_URL } from "./tests/helpers/test-env.ts";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/integration/**/*.test.ts"],
    globalSetup: ["tests/helpers/global-setup.ts"],
    // The app's own db clients pick these up, so tests exercise the real code paths.
    env: {
      DATABASE_URL: TEST_APP_URL,
      PLATFORM_DATABASE_URL: TEST_OWNER_URL,
      EMAIL_TRANSPORT: "console",
      LOG_LEVEL: "warn",
      APP_URL: "http://localhost:3000",
    },
    // Integration tests share one database; run files one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
