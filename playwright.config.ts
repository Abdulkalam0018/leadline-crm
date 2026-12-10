import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    timezoneId: "Europe/London",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /\.mobile\.spec\.ts$/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /\.mobile\.spec\.ts$/ },
  ],
  webServer: {
    // A throwaway database and deterministic AI answers, so tests never touch real data or spend credits.
    command: `rm -rf e2e/.data && npm run db:migrate && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: "file:./e2e/.data/test.db",
      LEADLINE_AI_MOCK: "1",
      ANTHROPIC_API_KEY: "",
      SIGNUPS_PER_IP_PER_15_MIN: "1000",
      DEMOS_PER_IP_PER_15_MIN: "1000",
    },
  },
});
