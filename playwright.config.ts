import { defineConfig, devices } from "@playwright/experimental-ct-react";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./src",
  // Only *.test.tsx — *.test.ts belongs to Vitest (see vitest.config.ts).
  // Without this, Playwright picks up Vitest files like src/theme/theme.test.ts,
  // which imports `vitest` and its `expect` globals collide with Playwright's.
  testMatch: ["**/*.test.tsx"],

  /* Run tests in files in parallel */

  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: 1,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [["html", { open: "never" }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Port to use for Playwright component endpoint. */
    ctPort: 3100,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",
    ctTemplateDir: "./test-setup",
  },
  timeout: 10000,

  /* Configure projects for major browsers */
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(process.env.CT_BROWSER_CHANNEL ? { channel: process.env.CT_BROWSER_CHANNEL } : {}),
        // Every test, passing or not, shows how it ended in the HTML report.
        // Only here, beside the visual baselines, to keep the report small.
        screenshot: "on",
      },
    },

    // Behaviour runs in every engine. A test that only compares a screenshot is
    // tagged @visual and stays in the canonical Chromium/Linux project above;
    // everything else is behaviour and runs here too, by default.
    ...(!process.env.CT_BROWSER_CHANNEL ? [
      { name: "firefox-behavior", use: { ...devices["Desktop Firefox"] }, ignoreSnapshots: true, grepInvert: /@visual|@synthetic-clipboard/ },
      { name: "webkit-behavior", use: { ...devices["Desktop Safari"] }, ignoreSnapshots: true, grepInvert: /@visual/ },
      // @desktop marks a test that lays out a canvas wider than a phone.
      { name: "mobile-behavior", use: { ...devices["Pixel 5"] }, ignoreSnapshots: true, grepInvert: /@visual|@desktop/ },
    ] : []),
  ],
});
