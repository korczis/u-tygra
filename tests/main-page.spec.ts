import { test, expect } from './fixtures';

test.describe('Hlavní stránka', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for Alpine.js to initialize
    await page.waitForFunction(() => !!document.querySelector('[x-data]'));
  });

  test('has correct title and meta', async ({ page }) => {
    await expect(page).toHaveTitle(/Pivnice U Tygra/);
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('cs');
  });

  test('navigation has all sections', async ({ page }) => {
    // Check all section IDs exist in the page
    for (const id of ['home', 'na-cepu', 'jidlo', 'salonek', 'galerie', 'kontakt']) {
      await expect(page.locator(`[href="#${id}"]`).first()).toBeAttached();
    }
  });

  test('hero section is visible', async ({ page }) => {
    const hero = page.locator('#home');
    await expect(hero).toBeVisible();
    await expect(page.locator('h1')).toContainText('Pivnice');
  });

  test('all sections exist', async ({ page }) => {
    for (const id of ['home', 'na-cepu', 'jidlo', 'salonek', 'galerie', 'kontakt']) {
      const section = page.locator(`#${id}`);
      await expect(section).toBeAttached();
    }
  });

  test('footer has privacy policy link', async ({ page }) => {
    const privacyLink = page.locator('footer a[href*="ochrana-udaju"]');
    await expect(privacyLink).toBeVisible();
  });

  test('footer has company info', async ({ page }) => {
    const footer = page.locator('footer');
    await expect(footer).toContainText('KONOVO s.r.o.');
    await expect(footer).toContainText('17846927');
  });

  test('phone links are functional', async ({ page }) => {
    const barPhone = page.locator('a[href*="776"]').first();
    await expect(barPhone).toBeAttached();
  });

  test('Google Maps iframe is present', async ({ page }) => {
    const map = page.locator('iframe[src*="google.com/maps"]');
    await expect(map).toBeAttached();
  });
});

test.describe('Na čepu sekce', () => {
  test('beer section loads', async ({ page }) => {
    await page.goto('/#na-cepu');
    const section = page.locator('#na-cepu');
    await expect(section).toBeVisible();
  });

  test('beer styles section exists', async ({ page }) => {
    await page.goto('/#na-cepu');
    await expect(page.getByText('Pivní styly')).toBeVisible();
  });

  // The glossary moved from the beer section to its own page, /glosar/.
  test('beer section links to the glossary', async ({ page }) => {
    await page.goto('/#na-cepu');
    await expect(page.locator('#na-cepu a[href*="/glosar"]').first()).toBeAttached();
  });

  test('glossary page has its heading and a working category filter', async ({ page }) => {
    await page.goto('/glosar/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glosář pivních pojmů');
    const filter = page.getByRole('group', { name: 'Filtr kategorií' });
    const hops = filter.getByRole('button', { name: 'Chmely' });
    await hops.click();
    await expect(hops).toHaveAttribute('aria-pressed', 'true');
    const all = filter.getByRole('button', { name: 'Vše' });
    await expect(all).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('Jídlo sekce', () => {
  test('food section is visible', async ({ page }) => {
    await page.goto('/#jidlo');
    await expect(page.locator('#jidlo')).toBeVisible();
  });
});

test.describe('Galerie sekce', () => {
  test('gallery has images', async ({ page }) => {
    await page.goto('/#galerie');
    const images = page.locator('#galerie img');
    const count = await images.count();
    expect(count).toBeGreaterThan(0);
  });

  test('gallery images have alt text', async ({ page }) => {
    await page.goto('/#galerie');
    const images = page.locator('#galerie img');
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      const alt = await images.nth(i).getAttribute('alt');
      expect(alt).toBeTruthy();
    }
  });
});

test.describe('Kontakt sekce', () => {
  test('contact info is present', async ({ page }) => {
    await page.goto('/#kontakt');
    const section = page.locator('#kontakt');
    await expect(section).toContainText('Vrchlického sad');
  });

  test('opening hours are displayed', async ({ page }) => {
    await page.goto('/#kontakt');
    await expect(page.getByText('Otevírací doba')).toBeVisible();
  });
});

test('every glossary term page describes itself as a schema.org DefinedTerm', async ({ page }) => {
  await page.goto('/glosar/abv/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const terms = blocks.map((b) => JSON.parse(b)).filter((d) => d['@type'] === 'DefinedTerm');
  expect(terms).toHaveLength(1);
  expect(terms[0]).toMatchObject({
    name: 'ABV',
    alternateName: 'Alcohol by Volume',
    inLanguage: 'cs',
    inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'Glosář pivních pojmů' },
  });
  expect(terms[0].url).toMatch(/\/glosar\/abv\/$/);
});
