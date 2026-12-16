import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/contact/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Any non-empty key turns the form on; the Turnstile script itself is
    // replaced by a stub in e2e/fixtures.ts.
    env: { NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'e2e-site-key' },
  },
});
