import { test, expect, Page } from './fixtures';

// Google Consent Mode v2 (the privacy policy promises analytics only with consent): GA starts
// with every storage denied, and only "Přijmout vše" in the Charlie banner grants analytics.

type Call = unknown[];

async function stubGoogle(page: Page) {
  await page.route('**/www.googletagmanager.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
}

async function calls(page: Page): Promise<Call[]> {
  return page.evaluate(() =>
    ((window as any).dataLayer || []).map((a: IArguments) => Array.from(a)));
}

function consentUpdates(list: Call[]) {
  return list
    .filter((c) => c[0] === 'consent' && c[1] === 'update')
    .map((c) => (c[2] as { analytics_storage: string }).analytics_storage);
}

test.describe('Analytics consent', () => {
  test.beforeEach(async ({ page }) => {
    await stubGoogle(page);
  });

  test('GA is configured only after every storage defaults to denied', async ({ page }) => {
    await page.goto('/');
    const list = await calls(page);
    const def = list.findIndex((c) => c[0] === 'consent' && c[1] === 'default');
    const config = list.findIndex((c) => c[0] === 'config');
    expect(def).toBeGreaterThanOrEqual(0);
    expect(def).toBeLessThan(config);
    expect(list[def][2]).toMatchObject({
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    expect(consentUpdates(list)).not.toContain('granted');
  });

  test('accepting grants analytics, and the choice holds on the next visit', async ({ page }) => {
    await page.goto('/');
    const banner = page.locator('#charlie-privacy-banner');
    await expect(banner).toBeVisible();
    await banner.locator('.privacy-btn-accept').click();
    await expect.poll(async () => consentUpdates(await calls(page))).toContain('granted');

    await page.reload();
    await expect(page.locator('#charlie-privacy-banner')).toHaveCount(0);
    await expect.poll(async () => consentUpdates(await calls(page))).toContain('granted');
  });

  test('"Pouze nezbytné" keeps analytics denied, now and on the next visit', async ({ page }) => {
    await page.goto('/');
    const banner = page.locator('#charlie-privacy-banner');
    await expect(banner).toBeVisible();
    await banner.locator('.privacy-btn-decline').click();
    await expect.poll(async () => consentUpdates(await calls(page))).toContain('denied');

    await page.reload();
    await expect(page.locator('#charlie-privacy-banner')).toHaveCount(0);
    await expect.poll(async () => consentUpdates(await calls(page))).toContain('denied');
    expect(consentUpdates(await calls(page))).not.toContain('granted');
  });

  test('a consent change without gtag on the page is a no-op', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#charlie-privacy-banner')).toBeVisible();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(() => {
      // A global function declaration cannot be deleted; overwrite it instead.
      (window as any).gtag = undefined;
      (window as any).charliePrivacy.updateGoogleConsent('granted');
    });
    expect(errors).toEqual([]);
  });
});
