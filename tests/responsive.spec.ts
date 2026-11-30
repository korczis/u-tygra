import AxeBuilder from '@axe-core/playwright';
import { test, expect, Page } from './fixtures';

// The written UI rules (.claude/CLAUDE.md "Mobile First & Responsive Design", rule
// project.mobile-first-responsive) as a gate: every page at every listed width has no
// horizontal scroll, every touch target on a phone is at least 44x44 CSS px, and axe-core finds
// no WCAG 2.0/2.1/2.2 A or AA violation on a phone (320) and on a desktop (1440).

const WIDTHS = [320, 768, 1024, 1440, 1920];
const HEIGHT = 900;
const AXE_WIDTHS = [320, 1440];
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const MIN_TARGET = 44;
const MAX_BAR = 81;

const MOCK_CSV = [
  '"","","Dnes specialni nabidka!","","",""',
  '"pivovar","nazev","styl","abv","ibu","cena"',
  '"Budvar","Svetly lezak","lezak","4.0%","22","49 Kc"',
  '"Matuska","Raptor IPA","ipa","6.3%","62","69 Kc"',
].join('\n');

type PageSpec = { path: string; ready: (page: Page) => Promise<void> };

const PAGES: PageSpec[] = [
  {
    path: '/',
    // The live beer list is rendered from the mocked CSV.
    ready: async (page) => {
      await expect(page.locator('.beer-card:visible').first()).toBeVisible({ timeout: 10000 });
    },
  },
  {
    path: '/glosar/',
    ready: async (page) => {
      await expect(page.locator('h1').first()).toBeVisible();
    },
  },
  {
    path: '/ochrana-udaju/',
    ready: async (page) => {
      await expect(page.locator('h1').first()).toBeVisible();
    },
  },
  {
    path: '/aktuality/',
    ready: async (page) => {
      await expect(page.locator('h1').first()).toBeVisible();
    },
  },
  {
    // Only the login gate: nothing behind it is reachable without signing in.
    path: '/admin/',
    ready: async (page) => {
      await expect(page.getByText('Přihlaste se pro správu')).toBeVisible();
    },
  },
  {
    path: '/404.html',
    ready: async (page) => {
      await expect(page.locator('h1')).toContainText('Tato stránka neexistuje');
    },
  },
  {
    // Served as-is from static/; the offline fallback of the PWA.
    path: '/offline.html',
    ready: async (page) => {
      await expect(page.locator('h1')).toHaveText('Jste offline');
    },
  },
];

async function open(page: Page, spec: PageSpec, width: number) {
  await page.setViewportSize({ width, height: HEIGHT });
  await page.route('**/spreadsheets/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/csv', body: MOCK_CSV }),
  );
  await page.goto(spec.path);
  await spec.ready(page);
  await page.waitForLoadState('load');
  // Measure the settled layout: entrance transitions move and fade boxes while they run.
  await page.waitForFunction(() => document.getAnimations().every((a) =>
    a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
}

// Touch targets (rule project.mobile-first-responsive; WCAG 2.5.5 size, 2.5.8 exceptions).
// A target is an element matching TARGETS that is
//   - rendered: it has a box larger than 1x1 px (the 1x1 px clip of `sr-only`, e.g. the skip
//     link before it gets focus, is no pointer target), passes checkVisibility with visibility
//     and opacity, and is not wholly outside the viewport's width (a closed off-canvas drawer);
//   - enabled: not :disabled and not aria-disabled="true";
//   - not an input of type hidden.
// It must measure at least 44x44 CSS px, unless it is INLINE IN TEXT, the WCAG 2.5.8 "inline"
// exception: its computed display is `inline` (a flex or grid item is blockified and never
// counts) and its block container (the nearest ancestor whose display is not inline-level or
// `contents`) holds non-whitespace text outside the target, i.e. it is a link inside a sentence
// of a paragraph or list item, whose height the line of running text decides.
const TARGETS = 'a[href], button, input, select, textarea, [role="button"]';

type Small = { what: string; width: number; height: number };

async function smallTargets(page: Page): Promise<Small[]> {
  return page.evaluate(
    ({ selector, min }) => {
      const blockContainer = (el: Element): Element => {
        let node = el.parentElement;
        while (node) {
          const display = getComputedStyle(node).display;
          if (!display.startsWith('inline') && display !== 'contents') return node;
          node = node.parentElement;
        }
        return document.body;
      };
      const inlineInText = (el: Element): boolean => {
        if (getComputedStyle(el).display !== 'inline') return false;
        const walker = document.createTreeWalker(blockContainer(el), NodeFilter.SHOW_TEXT);
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          if (el.contains(text)) continue;
          if ((text.textContent || '').trim()) return true;
        }
        return false;
      };
      const describe = (el: Element): string => {
        const id = el.id ? '#' + el.id : '';
        const label =
          el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim();
        const href = el.getAttribute('href');
        return `${el.tagName.toLowerCase()}${id} "${label.slice(0, 40)}"` +
          (href ? ` href=${href.slice(0, 40)}` : '');
      };
      const out: { what: string; width: number; height: number }[] = [];
      for (const el of Array.from(document.querySelectorAll(selector))) {
        if (el.matches('input[type="hidden"], :disabled, [aria-disabled="true"]')) continue;
        const box = el.getBoundingClientRect();
        if (box.width <= 1 && box.height <= 1) continue;
        if (box.right <= 0 || box.left >= window.innerWidth) continue;
        if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        if (inlineInText(el)) continue;
        const width = Math.round(box.width * 10) / 10;
        const height = Math.round(box.height * 10) / 10;
        if (width < min || height < min) out.push({ what: describe(el), width, height });
      }
      return out;
    },
    { selector: TARGETS, min: MIN_TARGET },
  );
}

for (const spec of PAGES) {
  test.describe(`Responsive ${spec.path}`, () => {
    for (const width of WIDTHS) {
      test(`no horizontal scroll at ${width}px`, async ({ page }) => {
        await open(page, spec, width);
        const { scrollWidth, innerWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(scrollWidth, `scrollWidth ${scrollWidth} > ${innerWidth}`)
          .toBeLessThanOrEqual(innerWidth);
      });

      // The navbar is one row: the horizontal bar shows only where all its items fit (lg and up),
      // below that the hamburger opens the accordion. Nothing wraps: the page header is no taller
      // than the bar (h-20 plus its 1px border) and every visible control lies inside it.
      test(`the navbar does not wrap at ${width}px`, async ({ page }) => {
        await open(page, spec, width);
        const spill = await page.evaluate((maxBar) => {
          const header = document.querySelector('body header');
          if (!header) return ['no header'];
          const bar = header.getBoundingClientRect();
          const out = bar.height > maxBar ? [`header is ${bar.height}px tall`] : [];
          for (const el of Array.from(header.querySelectorAll('a, button'))) {
            const box = el.getBoundingClientRect();
            if (box.width <= 1 || box.height <= 1) continue;
            if (box.top >= bar.top - 0.5 && box.bottom <= bar.bottom + 0.5) continue;
            out.push(`${(el.textContent || '').trim()} at ${box.top}-${box.bottom}` +
              ` outside ${bar.top}-${bar.bottom}`);
          }
          return out;
        }, MAX_BAR);
        expect(spill, spill.join('\n')).toEqual([]);
      });

      if (width < 768) {
        test(`touch targets are at least ${MIN_TARGET}px at ${width}px`, async ({ page }) => {
          await open(page, spec, width);
          const small = await smallTargets(page);
          const lines = small.map((s) => `${s.what} ${s.width}x${s.height}`);
          expect(lines, lines.join('\n')).toEqual([]);
        });
      }

      if (AXE_WIDTHS.includes(width)) {
        test(`axe finds no WCAG A/AA violation at ${width}px`, async ({ page }) => {
          await open(page, spec, width);
          const axe = new AxeBuilder({ page }).withTags(AXE_TAGS);
          const results = await axe.analyze();
          const lines = results.violations.map(
            (v) => `${v.id} (${v.impact}): ` +
              v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | '),
          );
          expect(lines, lines.join('\n')).toEqual([]);
        });
      }
    }
  });
}
