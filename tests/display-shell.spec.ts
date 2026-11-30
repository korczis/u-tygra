import { test, expect, Page } from './fixtures';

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

    test('opening focuses the drawer toggle; closing leaves no focus on hidden controls', async ({
      page,
    }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await page.keyboard.press('m');
      const toggle = page.locator('#display-navbar [data-drawer-toggle]').first();
      await expect(toggle).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('#display-navbar')).toBeHidden();
      const inShell = await page.evaluate(() => {
        const el = document.activeElement;
        return !!el && !!el.closest('#display-navbar, #display-sidebar');
      });
      expect(inShell).toBe(false);
    });

    test('repeated open and close are no-ops', async ({ page }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await page.keyboard.press('Escape'); // closing a closed shell
      await expect(page.locator('#display-navbar')).toBeHidden();
      await page.evaluate(() => {
        (window as any).displayShell.open();
        (window as any).displayShell.open(); // opening an open shell
      });
      await expect(page.locator('#display-navbar')).toBeVisible();
    });

    test('a TV remote that sends only keyCode toggles the shell', async ({ page }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await page.evaluate(() => {
        const ev = new KeyboardEvent('keydown', { bubbles: true });
        Object.defineProperty(ev, 'keyCode', { get: () => 77 });
        document.dispatchEvent(ev);
      });
      await expect(page.locator('#display-navbar')).toBeVisible();
    });

    test('touch re-arms the idle timer', async ({ page }) => {
      await page.clock.install();
      await page.goto(path + '?shell=1');
      await page.clock.fastForward(50_000);
      await page.evaluate(() => document.dispatchEvent(new Event('touchstart')));
      await page.clock.fastForward(50_000);
      await expect(page.locator('#display-navbar')).toBeVisible();
    });

    test('opens on a body without classes and closes without Flowbite', async ({ page }) => {
      await page.goto(path);
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await page.evaluate(() => {
        document.body.className = '';
        (window as any).displayShell.open();
      });
      await expect(page.locator('#display-navbar')).toBeVisible();
      await page.evaluate(() => { delete (window as any).FlowbiteInstances; });
      await page.keyboard.press('Escape');
      await expect(page.locator('#display-navbar')).toBeHidden();
    });

    test('activity keeps the shell open and a minute of idleness closes it', async ({ page }) => {
      await page.clock.install();
      await page.goto(path + '?shell=1');
      const navbar = page.locator('#display-navbar');
      await expect(navbar).toBeVisible();
      await page.clock.fastForward(50_000);
      await page.keyboard.press('ArrowDown'); // any key other than M and Escape re-arms the timer
      await page.clock.fastForward(50_000);
      await expect(navbar).toBeVisible();
      await page.clock.fastForward(11_000);
      await expect(navbar).toBeHidden();
    });

    test('without the Tailwind build the shell stays shut over the beer list', async ({ page }) => {
      await page.route('**/css/tailwind.css', (route) => route.abort());
      await page.goto(path + '?shell=1');
      await page.waitForSelector('#beer-table', { timeout: 10000 });
      await expect(page.locator('#display-navbar')).toBeHidden();
      expect(await page.evaluate(() => document.body.classList.contains('shell-open'))).toBe(false);
    });
  });
}

test('the shell script is inert on a page without the shell', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/glosar/');
  await page.addScriptTag({ url: '/js/display-shell.js' });
  expect(await page.evaluate(() => typeof (window as any).displayShell)).toBe('undefined');
  expect(errors).toEqual([]);
});
