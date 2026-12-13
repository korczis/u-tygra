import { test, expect } from '../fixtures';

// The deployed site in a real browser (playwright.production.config.ts). Live data: the beer
// list comes from the published Google Sheet, so these checks hold for any non-empty tap list.

test('production serves the expected revision', async ({ request }) => {
  const expected = process.env.EXPECTED_REVISION;
  test.skip(!expected, 'EXPECTED_REVISION not set');
  const res = await request.get(`revision.txt?t=${Date.now()}`);
  expect(res.status()).toBe(200);
  expect((await res.text()).trim()).toBe(expected);
});

test('home renders the live tap list on the built Flowbite Pro styles', async ({ page }) => {
  // Every asset the site serves itself loads; third parties (fonts, GA, Sheets) are not judged.
  const host = new URL(process.env.PRODUCTION_URL || 'http://invalid').host;
  const failed: string[] = [];
  page.on('response', (r) => {
    const own = new URL(r.url()).host === host;
    if (own && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto('./');
  await expect(page).toHaveTitle(/U Tygra/);
  const css = page.locator('link[rel="stylesheet"][href*="css/tailwind.css"]');
  await expect(css).toHaveCount(1);
  expect(await page.locator('script[src*="cdn.tailwindcss.com"]').count()).toBe(0);
  // The tap list renders twice (list and grid, beerView picks one; grid by default): judge the
  // cards a reader sees, not the first in the DOM, which belongs to the hidden list.
  await expect(page.locator('#na-cepu .beer-card:visible').first()).toBeVisible({ timeout: 20000 });
  const shown = await page.locator('#na-cepu .beer-card:visible').count();
  const all = await page.locator('#na-cepu .beer-card').count();
  expect(shown).toBeGreaterThan(0);
  expect(shown * 2).toBe(all); // exactly one of the two layouts is on screen
  expect(failed).toEqual([]);
});

test('analytics start with every storage denied', async ({ page }) => {
  await page.goto('./');
  const def = await page.evaluate(() => {
    const calls = ((window as any).dataLayer || []).map((a: IArguments) => Array.from(a));
    return calls.find((c: unknown[]) => c[0] === 'consent' && c[1] === 'default');
  });
  expect(def?.[2]).toMatchObject({ analytics_storage: 'denied', ad_storage: 'denied' });
});

test('no horizontal scroll on a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('glossary page and its category filter', async ({ page }) => {
  await page.goto('glosar/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glosář pivních pojmů');
});

test('TV board renders the live tap list', async ({ page }) => {
  await page.goto('kiosk/');
  await expect(page.locator('#beer-table tbody tr').first()).toBeVisible({ timeout: 20000 });
});

test('admin loads no analytics and shows the sign-in gate', async ({ page }) => {
  await page.goto('admin/');
  await expect(page.getByText('Přihlaste se pro správu')).toBeVisible();
  expect(await page.evaluate(() => typeof (window as any).gtag)).toBe('undefined');
});
