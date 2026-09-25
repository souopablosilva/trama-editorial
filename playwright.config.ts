import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "PORT=4173 APP_URL=http://127.0.0.1:4173 VITE_APP_TITLE='Trama Editorial — sistema para criar, organizar e operar publicações independentes.' pnpm dev",
    url: "http://127.0.0.1:4173/health/live",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
