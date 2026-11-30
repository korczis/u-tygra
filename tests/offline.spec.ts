import { test, expect } from './fixtures';

// static/offline.html: the visitor's own URL comes back by itself once the network does, and
// the retry button reloads it by hand.

test.describe('Offline page', () => {
  test('reloads itself when the browser is back online', async ({ page }) => {
    await page.goto('/offline.html');
    await expect(page.locator('h1')).toHaveText('Jste offline');
    // Well inside the page's own 5 s poll, so only the online listener can reload it this fast.
    const reloaded = page.waitForEvent('load', { timeout: 2000 });
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await reloaded;
    expect(new URL(page.url()).pathname).toBe('/offline.html');
  });

  test('the retry button reloads the page', async ({ page }) => {
    await page.goto('/offline.html');
    const reloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Zkusit znovu' }).click();
    await reloaded;
    expect(new URL(page.url()).pathname).toBe('/offline.html');
  });
});
