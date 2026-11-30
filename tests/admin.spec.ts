import { test, expect } from './fixtures';

// Helper: login via local fallback and wait for admin content
async function loginAndWait(page) {
  await page.locator('button').filter({ hasText: 'Přihlásit se' }).first().click();
  // Wait for tab bar to appear (auth gate opens)
  await expect(page.getByRole('tab', { name: 'Akce' })).toBeVisible({ timeout: 5000 });
}

test.describe('Admin stránka', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/');
  });

  test('admin page loads with login gate', async ({ page }) => {
    await expect(page.locator('h2').first()).toContainText('Administrace');
    await expect(page.getByText('Přihlaste se pro správu')).toBeVisible();
  });

  test('has Firebase config', async ({ page }) => {
    const hasFirebase = await page.evaluate(() => !!(window as any).FIREBASE_CONFIG);
    expect(hasFirebase).toBe(true);
  });

  test('loads no analytics, so no consent banner covers the edit dialogs', async ({ page }) => {
    const hasGtag = await page.evaluate(() => typeof (window as any).gtag);
    expect(hasGtag).toBe('undefined');
    await expect(page.locator('#charlie-privacy-banner')).toHaveCount(0);
  });

  test('login button is visible', async ({ page }) => {
    await expect(page.locator('button').filter({ hasText: 'Přihlásit se' }).first()).toBeVisible();
  });

  test('has no navigation link from main page', async ({ page }) => {
    await page.goto('/');
    const adminLinks = page.locator('a[href*="admin"]');
    await expect(adminLinks).toHaveCount(0);
  });

  test('local auth fallback works and shows all tabs', async ({ page }) => {
    await loginAndWait(page);

    await expect(page.getByRole('tab', { name: 'Akce' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Fotografie' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Nastavení' })).toBeVisible();
  });

  test('dashboard stats are visible after login', async ({ page }) => {
    await loginAndWait(page);
    // Stats grid has 3 cards: Akce count, Fotografie count, Firebase status
    const statsGrid = page.locator('.grid.grid-cols-3');
    await expect(statsGrid).toBeVisible();
    await expect(statsGrid.locator('text=Akce')).toBeVisible();
    await expect(statsGrid.locator('text=Fotografie')).toBeVisible();
    await expect(statsGrid.locator('text=Firebase')).toBeVisible();
  });

  test('events tab — create and delete event', async ({ page }) => {
    await loginAndWait(page);

    // Click "Přidat akci"
    await page.locator('button').filter({ hasText: 'Přidat akci' }).click();

    // Wait for modal to appear
    await expect(page.locator('.fixed.inset-0')).toBeVisible();

    // Fill form
    await page.fill('#event-title', 'Test akce');
    await page.fill('#event-date', '2026-12-31');
    await page.fill('#event-time', '20:00');

    // Save — scroll into view for sticky footer
    const saveBtn = page.locator('.fixed.inset-0').getByRole('button', { name: 'Uložit', exact: true });
    await saveBtn.scrollIntoViewIfNeeded();
    await saveBtn.click();

    // Verify event appears (formatted Czech date or raw)
    await expect(page.getByText('Test akce')).toBeVisible();

    // Delete the event
    page.on('dialog', dialog => dialog.accept());
    await page.locator('button[aria-label="Smazat akci"]').first().click();
  });

  test('settings tab — has all sections', async ({ page }) => {
    await loginAndWait(page);
    await page.getByRole('tab', { name: 'Nastavení' }).click();

    await expect(page.getByText('Oznámení na webu')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Google Sheets' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kiosk režim' })).toBeVisible();
    await expect(page.getByText('Export dat')).toBeVisible();
  });

  test('settings tab — announcement save shows toast', async ({ page }) => {
    await loginAndWait(page);
    await page.getByRole('tab', { name: 'Nastavení' }).click();

    await page.fill('input[placeholder*="Dnes hraje"]', 'Testovací oznámení');
    await page.locator('button').filter({ hasText: 'Uložit oznámení' }).click();

    await expect(page.getByText('Oznámení uloženo')).toBeVisible({ timeout: 3000 });
  });

  test('photos tab — upload button and filters exist', async ({ page }) => {
    await loginAndWait(page);
    await page.getByRole('tab', { name: 'Fotografie' }).click();

    await expect(page.getByText('Nahrát fotky')).toBeVisible();
    // Photo category filters
    const photosPanel = page.locator('#admin-panel-photos');
    await expect(photosPanel.locator('button').filter({ hasText: /^Vše$/ })).toBeVisible();
    await expect(photosPanel.locator('button').filter({ hasText: /^Interiér$/ })).toBeVisible();
  });

  test('sign out returns to login gate', async ({ page }) => {
    await loginAndWait(page);
    await page.locator('button').filter({ hasText: 'Odhlásit' }).click();

    await expect(page.getByText('Přihlaste se pro správu')).toBeVisible();
  });
});
