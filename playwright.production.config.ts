import { defineConfig } from '@playwright/test';

// The deployed site, checked in a real browser after each deploy (pages.yml job `verify`):
//   PRODUCTION_URL=https://korczis.github.io/u-tygra EXPECTED_REVISION=<sha> \
//     npx playwright test --config playwright.production.config.ts
const url = process.env.PRODUCTION_URL;
if (!url) throw new Error('PRODUCTION_URL is required, e.g. https://korczis.github.io/u-tygra');

export default defineConfig({
  testDir: './tests/production',
  fullyParallel: true,
  retries: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: url.replace(/\/?$/, '/'),
    locale: 'cs-CZ',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
