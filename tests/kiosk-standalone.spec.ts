import { test, expect, Page } from '@playwright/test';

// Mock CSV data for deterministic testing
const MOCK_CSV = [
  '"","","Dnes specialni nabidka!","","",""',
  '"pivovar","nazev","styl","abv","ibu","cena"',
  '"Budvar","Svetly lezak","lezak","4.0%","22","49 Kc"',
  '"Matuska","Raptor IPA","ipa","6.3%","62","69 Kc"',
  '"Rohozec","Skalak","svetle","4.7%","","42 Kc"',
].join('\n');

const EMPTY_CSV = '';
const MALFORMED_CSV = '<html><body>Error 429</body></html>';

function mockCSV(page: Page, csv: string, status = 200) {
  return page.route('**/spreadsheets/**', (route) => {
    route.fulfill({
      status,
      contentType: 'text/csv',
      body: csv,
    });
  });
}

test.describe('Standalone Kiosk (/kiosk/)', () => {
  test.beforeEach(async ({ page }) => {
    await mockCSV(page, MOCK_CSV);
  });

  test('page loads with beer table', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    const rows = page.locator('#beer-table tbody tr');
    await expect(rows).toHaveCount(3);
  });

  test('announcement is displayed from CSV row 1', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    const ann = page.locator('#announcement');
    await expect(ann).toBeVisible();
    await expect(ann).toContainText('Dnes specialni nabidka!');
  });

  test('ticker bar is present with label', async ({ page }) => {
    await page.goto('/kiosk/');
    await expect(page.locator('.ticker-label')).toContainText('U Tygra');
    await expect(page.locator('#ticker-text')).toBeVisible();
  });

  test('glossary overlay is hidden initially', async ({ page }) => {
    await page.goto('/kiosk/');
    const overlay = page.locator('#glossary-overlay');
    await expect(overlay).toBeHidden();
  });

  test('console APIs are exposed', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });

    const hasKiosk = await page.evaluate(() => typeof (window as any).kiosk === 'object');
    const hasTicker = await page.evaluate(() => typeof (window as any).ticker === 'object');
    expect(hasKiosk).toBe(true);
    expect(hasTicker).toBe(true);
  });

  test('ticker is running after load', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    // Ticker starts continuous loop — may be idle (waiting for content) or scrolling
    const state = await page.evaluate(() => (window as any).ticker.state());
    expect(['idle', 'scrolling', 'pause']).toContain(state);
  });

  test('beer data shows correct values', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });

    const firstBeer = page.locator('#beer-table tbody tr').first();
    await expect(firstBeer.locator('.td-name')).toContainText('Svetly lezak');
    await expect(firstBeer.locator('.td-brewery')).toContainText('Budvar');
    await expect(firstBeer.locator('.td-abv')).toContainText('4.0%');
  });

  test('deduplication works — same beer not shown twice', async ({ page }) => {
    const csvWithDupe = [
      '"","","",""',
      '"pivovar","nazev","styl","cena"',
      '"Budvar","Svetly lezak","lezak","49"',
      '"Budvar","Svetly lezak","lezak","49"',
      '"Matuska","Raptor","ipa","69"',
    ].join('\n');
    await page.unroute('**/spreadsheets/**');
    await mockCSV(page, csvWithDupe);
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    const rows = page.locator('#beer-table tbody tr');
    await expect(rows).toHaveCount(2);
  });
});

test.describe('Standalone Kiosk — Error Handling', () => {
  test('shows loading message on HTTP error (first load)', async ({ page }) => {
    await mockCSV(page, '', 500);
    await page.goto('/kiosk/');
    // Should show error in loading element
    await expect(page.locator('#loading')).toBeVisible();
  });

  test('empty CSV does not crash', async ({ page }) => {
    await mockCSV(page, EMPTY_CSV);
    await page.goto('/kiosk/');
    // Wait for fetch to complete, page should not crash
    await page.waitForTimeout(2000);
    // No beer table, but page is alive
    const table = page.locator('#beer-table');
    await expect(table).toHaveCount(0);
  });

  test('malformed CSV does not produce blank screen', async ({ page }) => {
    await mockCSV(page, MALFORMED_CSV);
    await page.goto('/kiosk/');
    await page.waitForTimeout(2000);
    // Page should still be functional (loading or error state, not blank)
    const body = page.locator('body');
    const text = await body.textContent();
    expect(text!.length).toBeGreaterThan(0);
  });
});

test.describe('Standalone Kiosk — Overlay', () => {
  test('?dynamic=false disables overlay', async ({ page }) => {
    await mockCSV(page, MOCK_CSV);
    await page.goto('/kiosk/?dynamic=false');
    await page.waitForSelector('#beer-table', { timeout: 10000 });

    const hasOverlayVisible = await page.evaluate(() => (window as any)._overlayVisible);
    expect(hasOverlayVisible).toBeFalsy();

    // Verify kiosk API is not available when dynamic=false
    const hasKiosk = await page.evaluate(() => typeof (window as any).kiosk === 'object');
    expect(hasKiosk).toBe(false);
  });

  test('overlay can be triggered via console API', async ({ page }) => {
    // Mock glossary data too
    await page.route('**/glosar-data/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { title: 'Chmel', en: 'Hops', desc: 'Aromaticka bylina.', funfact: 'Chmel je pribehem.' },
          { title: 'Slad', en: 'Malt', desc: 'Zaklad piva.', funfact: null },
        ]),
      });
    });
    await mockCSV(page, MOCK_CSV);
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    // Wait for glossary to load
    await page.waitForTimeout(1000);

    // Trigger overlay
    await page.evaluate(() => (window as any).kiosk.showTerm(0));
    await page.waitForTimeout(500);

    const overlay = page.locator('#glossary-overlay');
    await expect(overlay).toBeVisible();
    await expect(page.locator('#gc-title')).toContainText('Chmel');

    // _overlayVisible should be true
    const visible = await page.evaluate(() => (window as any)._overlayVisible);
    expect(visible).toBe(true);
  });
});

test.describe('Standalone Kiosk — Ticker State Machine', () => {
  test.beforeEach(async ({ page }) => {
    await mockCSV(page, MOCK_CSV);
    await page.route('**/glosar-data/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { title: 'Test', en: 'Test', desc: 'Desc', funfact: 'Fun fact here' },
        ]),
      });
    });
  });

  test('wisdom trigger changes ticker state', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // Trigger wisdom
    await page.evaluate(() => (window as any).ticker.showWisdom());
    await page.waitForTimeout(100);

    const state = await page.evaluate(() => (window as any).ticker.state());
    // Should be in an animation state (fadeout, scrolling, etc.)
    expect(['fadeout', 'scrolling', 'pause', 'fadein']).toContain(state);
  });

  test('promo trigger scrolls text', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });

    await page.evaluate(() => (window as any).ticker.showPromo());
    await page.waitForTimeout(100);

    const state = await page.evaluate(() => (window as any).ticker.state());
    expect(state).not.toBe('idle');
  });

  test('custom text scroll works', async ({ page }) => {
    await page.goto('/kiosk/');
    await page.waitForSelector('#beer-table', { timeout: 10000 });

    const result = await page.evaluate(() => (window as any).ticker.scrollText('Hello World'));
    expect(result).toBe('Scrolling');
  });
});
