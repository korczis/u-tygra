import { test, expect, Page } from '@playwright/test';

// The Flowbite Pro shell on the full-screen displays: in the markup, hidden on the display,
// opened by staff with the M key or ?shell=1.

const MOCK_CSV = [
  '"","","Dnes specialni nabidka!","","",""',
  '"pivovar","nazev","styl","abv","ibu","cena"',
  '"Budvar","Svetly lezak","lezak","4.0%","22","49 Kc"',
  '"Matuska","Raptor IPA","ipa","6.3%","62","69 Kc"',
].join('\n');

function mockCSV(page: Page) {
  return page.route('**/spreadsheets/**', (route) => {
    route.fulfill({ status: 200, contentType: 'text/csv', body: MOCK_CSV });
  });
}

for (const path of ['/kiosk/', '/vyveska/']) {
  test.describe(`Display shell (${path})`, () => {
    test.beforeEach(async ({ page }) => {
      await mockCSV(page);
    });

    test('navbar and sidebar are in the markup but hidden on the display', async ({ page }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await expect(page.locator('#display-navbar')).toHaveCount(1);
      await expect(page.locator('aside[aria-label="Sidebar"]')).toHaveCount(1);
      await expect(page.locator('#display-navbar')).toBeHidden();
      await expect(page.locator('#display-sidebar')).toBeHidden();
      await expect(page.locator('#beer-table tbody tr')).toHaveCount(2);
    });

    test('the M key opens the navbar and closes it again', async ({ page }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await page.keyboard.press('m');
      await expect(page.locator('#display-navbar')).toBeVisible();
      await page.keyboard.press('m');
      await expect(page.locator('#display-navbar')).toBeHidden();
    });

    test('?shell=1 opens the shell and the Flowbite drawer opens the sidebar', async ({ page }) => {
      await page.goto(path + '?shell=1');
      const navbar = page.locator('#display-navbar');
      await expect(navbar).toBeVisible();
      await expect(navbar).toHaveCSS('position', 'fixed');
      const sidebar = page.locator('#display-sidebar');
      await expect(sidebar).not.toBeInViewport();
      await page.locator('[data-drawer-toggle="display-sidebar"]').first().click();
      await expect(sidebar).toBeInViewport();
      await expect(sidebar.locator('a[aria-current="page"]')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(navbar).toBeHidden();
    });
  });
}
