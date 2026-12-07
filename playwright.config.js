import { defineConfig, devices } from '@playwright/test'

const ci = !!process.env.CI

/**
 * End-to-end smoke tests. They run against the production build (`npm run build`) served by
 * `npm run preview`, with the local copy of the data (never the live database).
 *
 * Browser: Playwright's own Chromium (install once with `npx playwright install chromium`), or a
 * browser already on your PC: set PLAYWRIGHT_CHANNEL=msedge (Windows) or PLAYWRIGHT_CHANNEL=chrome.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
    },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/',
    reuseExistingServer: !ci,
  },
})
