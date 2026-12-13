import { defineConfig, devices } from "@playwright/test";

/**
 * `npm run test:e2e` runs against the dev server (fast feedback). `npm run test:e2e:prod` builds and runs against
 * `next start` on port 3100: the reference run for milestones (dev compiles on demand and slows down under load).
 */
const prod = process.env.E2E_PROD === "1";
const port = Number(process.env.E2E_PORT ?? (prod ? 3100 : 3000));

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: prod ? `npm run build && npx next start -p ${port}` : `npm run dev -- -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !prod,
    timeout: prod ? 300_000 : 120_000,
    // Deterministic, free answers in tests; live Gemini tests opt in with ASSISTANT_MODE=ia (see assistant-ia.spec.ts).
    env: { ASSISTANT_MODE: process.env.ASSISTANT_MODE ?? "demo" },
  },
});
