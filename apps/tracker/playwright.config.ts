import { defineConfig } from "@playwright/test";
import { E2E_BASE_URL, E2E_PORT, TEST_DATABASE_URL } from "./e2e/env";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: E2E_BASE_URL,
    locale: "ru-RU",
    timezoneId: "Europe/Moscow",
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  webServer: {
    command: `pnpm exec next dev --hostname 127.0.0.1 --port ${E2E_PORT}`,
    url: E2E_BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: TEST_DATABASE_URL,
      TEST_DATABASE_URL,
      DEMO_DATABASE_URL: TEST_DATABASE_URL,
      HOSTNAME: "127.0.0.1",
      PORT: String(E2E_PORT),
      NEXT_DIST_DIR: ".next-e2e",
      GITHUB_TOKEN: "",
    },
  },
});
