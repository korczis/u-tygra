import { test, expect } from './fixtures';

test.describe('Privacy Policy stránka', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ochrana-udaju/');
  });

  test('page loads with correct heading', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Zásady ochrany osobních údajů');
  });

  test('contains company info', async ({ page }) => {
    await expect(page.locator('main')).toContainText('KONOVO s.r.o.');
    await expect(page.locator('main')).toContainText('17846927');
  });

  test('contains GDPR sections', async ({ page }) => {
    // Check key sections exist
    await expect(page.locator('main')).toContainText('Správce osobních údajů');
    await expect(page.locator('main')).toContainText('Účely zpracování');
    await expect(page.locator('main')).toContainText('Vaše práva');
    await expect(page.locator('main')).toContainText('Kontakt');
  });

  test('breadcrumb leads back home', async ({ page }) => {
    const home = page.locator('main nav[aria-label] a').filter({ hasText: 'Domů' });
    await expect(home).toBeVisible();
    await home.click();
    await expect(page).toHaveURL(/127\.0\.0\.1:1111\/?$/);
  });

  test('mentions Google Analytics', async ({ page }) => {
    await expect(page.locator('main')).toContainText('Google Analytics');
  });
});
