// The Playwright `test` every spec imports (rule project.new-code-tested). With
// E2E_COVERAGE=<dir> each test records V8 block coverage of the site's own scripts
// (static/**/*.js, served at /**/*.js) in real Chromium from each page's first byte, across
// navigations and for every page the test's context opens, and writes the lines that ran and
// never ran to <dir>/<test id>.json for tests/coverage/coverage.mjs. Without E2E_COVERAGE
// nothing is recorded and the fixture is inert.
import { test as base, expect, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const v8lines = require('./coverage/v8lines.cjs');

const DIR = process.env.E2E_COVERAGE || '';
const ROOT = join(__dirname, '..');
// /js/app.js, /js/app.js?v=4, /js/lib/pivní.mjs -> static/js/...; vendored bundles are not judged.
const SCRIPT = /^\/(.+\.(?:m?js|cjs))$/;
const VENDORED = /^static\/js\/vendor\//;

type Painted = { source: string; state: Int8Array };
type Entries = Awaited<ReturnType<Page['coverage']['stopJSCoverage']>>;

function absorb(entries: Entries, painted: Map<string, Painted>) {
  for (const entry of entries) {
    let path = '';
    try {
      path = decodeURIComponent(new URL(entry.url).pathname);
    } catch {
      continue;
    }
    const m = SCRIPT.exec(path);
    if (!m) continue;
    const file = `static/${m[1]}`;
    if (VENDORED.test(file) || !existsSync(join(ROOT, file))) continue;
    const source = readFileSync(join(ROOT, file), 'utf8');
    // Offsets are only meaningful against the bytes the browser ran.
    if (entry.source !== undefined && entry.source !== source) continue;
    const state = v8lines.paint(source, entry.functions);
    const was = painted.get(file);
    painted.set(file, { source, state: was ? v8lines.merge(was.state, state) : state });
  }
}

export const test = base.extend<{ jsCoverage: void }>({
  jsCoverage: [
    async ({ page, context, browserName }, use, testInfo) => {
      const on = !!DIR && browserName === 'chromium';
      const pages = new Set<Page>();
      const start = async (p: Page) => {
        if (pages.has(p)) return;
        pages.add(p);
        await p.coverage.startJSCoverage({ resetOnNavigation: false }).catch(() => {});
      };
      // Every page of the test's context is recorded: popups and context.newPage() included.
      const onPage = (p: Page) => { void start(p); };
      if (on) {
        await start(page);
        context.on('page', onPage);
      }
      await use();
      if (!on) return;
      context.off('page', onPage);
      const painted = new Map<string, Painted>();
      for (const p of pages) {
        try {
          absorb(await p.coverage.stopJSCoverage(), painted);
        } catch {
          // a page the test closed holds nothing left to read
        }
      }
      // The painting itself, per character: tests that each ran one branch of the same line
      // add up to a covered line only when merged character by character.
      const out: Record<string, { length: number; state: number[] }> = {};
      for (const [file, { source, state }] of painted) {
        out[file] = { length: source.length, state: v8lines.encode(state) };
      }
      mkdirSync(DIR, { recursive: true });
      writeFileSync(join(DIR, `${testInfo.testId}.json`), JSON.stringify(out));
    },
    { auto: true },
  ],
});

export { expect };
export type { Page } from '@playwright/test';
