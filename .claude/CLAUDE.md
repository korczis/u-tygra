# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static website for Pivnice U Tygra, a Czech pub in Brno. Built with Zola (Rust-based SSG), Alpine.js for interactivity, and Tailwind CSS v4 with the Flowbite plugin, built to `static/css/tailwind.css`. Single-page application with live beer menu pulled from Google Sheets CSV export.

Primary language is Czech (cs) with proper diacritics. All UI text, menu items, and business content are in Czech.

## Build & Development Commands

```bash
zola serve                # Dev server on port 1111 with hot reload
zola build                # Production build to public/
zola check                # Validate links and content structure
make quality-check        # Full quality gates (content + links + zola check)
make test                 # Alias for quality-check
make full-check           # clean + analyze + quality + build + test-links + health report
make clean                # Remove public/, .cache/, .sass-cache/
make help                 # List all 50+ Makefile targets

# Link integrity testing
make test-links           # Full: external URLs + internal paths + data
make test-links-external  # Brewery, CDN, social URLs only
make test-links-internal  # Internal paths in public/ (needs build)
make test-links-data      # Google Sheets CSV data validation
make test-links-offline   # Internal checks only (no network)

# Enforced gates (CI runs them before either Pages deploy)
make coverage             # Playwright E2E in Chromium + refuse changed static/js lines no test ran
make design-kit           # Flowbite Pro kit (majordomus design kit --check) + licence
make verify               # quality-check + coverage + design-kit
```

Specs import `test`/`expect` from `tests/fixtures.ts` (not `@playwright/test`): the fixture records
the coverage the gate judges. Rules: `project.new-code-tested`, `project.ui-uses-flowbite-pro`.

Requires the Zola in `.zola-version` (0.23.4): CI, both deploys and the pre-commit hook use it. Alpine.js is loaded via CDN. Tailwind + Flowbite are built ahead of time from
`styles/tailwind.css` into `static/css/tailwind.css` (committed, so `zola build` needs no Node):
after changing classes in templates or `static/js`, run `make css` (or `npm ci && npm run build:css`)
and commit the regenerated file. `npm run build:js` (also run by `make css`) copies the Flowbite JS
for the display shell into `static/js/vendor/`, committed the same way.

## Architecture

### Single-Page Structure

One Zola page (`content/_index.md`) rendered through `templates/index.html` -> `templates/base.html`. Sections: hero, beer menu (na-cepu), food menu (jidlo), private room (salonek), gallery (galerie), contact (kontakt). Alpine.js handles navigation, scroll tracking, and data fetching.

### Live Beer Data Flow

```
app.js loads -> fetch(SHEETS_CSV_URL) -> parseBeerCSV() -> window.__BEER_DATA__ (eager preload)
Alpine init -> refreshBeerData() -> liveBeers[] + announcement (later refreshes re-fetch)
```

The CSV is fetched client-side from a public Google Sheets export URL and parsed on the main
thread by `parseBeerCSV()`. The URLs are literals in `app.js` (`SHEETS_CSV_URL`, `DRINKS_CSV_URL`,
`FOOD_CSV_URL`) and in `kiosk.html`/`vyveska.html` (`CSV_URL`); the `zola.toml` `extra.sheets_*`
keys hold the same values but no template reads them. `CSVWorkerManager` (`csv-worker.js`) is
instantiated and never called.

**CSV column mapping** (from Google Sheets): Row 1 columns [2]-[5] form the announcement text.
Beer rows use: `pivovar` (brewery), `nazev` (name), `styl` (style ID matching `beerStyles[].id`),
`abv`, `ibu`, `cena` (price in CZK).

**CRITICAL** (rule `project.beer-data-contract`): the mapping lives in five parsers -
`parseBeerCSV()` and `parseCSVFallback()` in `app.js`, `parseCSVData()` in `csv-worker.js`, and
the inline ES5 parsers of `kiosk.html` and `vyveska.html`. A mapping change updates all five.
Details: `.ai/repo/knowledge/curated/beer-menu-data-flow.md`.

### Key Data in app.js

`static/js/app.js` is the entire Alpine.js application (~1200 lines). It contains:
- `breweryUrls` / `breweryIcons` — lookup tables for 25+ breweries (name -> URL, name -> icon category)
- `beerStyles` — 14 style categories with Czech/English names, colors, ABV/IBU/EBC ranges, pairing, temperature, glass
- `glossary` — 38 beer terms with Czech descriptions, organized by category
- `foodItems` — full food menu with prices in CZK, categorized as `cold` / `warm`
- `didYouKnow` — 14 rotating beer trivia facts (Czech with diacritics)
- `CharlieAnalytics` — GA4 event tracking class (beer views, brewery clicks, style filters, PWA engagement)
- `hours` — opening hours array
- `navItems` — navigation with section metadata (title, description) for dynamic OG tags

When adding a new brewery, update both `breweryUrls` and `breweryIcons` objects in `app.js`, and add the URL to `.aiad/commands/test-links` BREWERY_URLS array.

### URL Parameters

- `?kiosk=1` — activates kiosk mode (full-screen beer board, auto-refresh every 2min, cursor hidden)
- `?shell=1` on `/kiosk/` and `/vyveska/` — opens the Flowbite Pro shell (navbar + sidebar drawer,
  `templates/partials/display-shell.html`). It is always in the markup and hidden on the display;
  the M key toggles it, Escape or 60 s idle closes it (`static/js/display-shell.js`). These two
  pages are Alpine-free and the only ones that load Flowbite JS (`static/js/vendor/flowbite.min.js`).

### Features

- **Scroll-snap**: CSS `scroll-snap-type: y proximity` on sections for page-like navigation
- **Dynamic OG tags**: Meta tags update per section (og:title, og:description, twitter:*) via `updateSectionMeta()`
- **Bookmarkable URLs**: Hash-based navigation with `history.replaceState`, hashchange listener for back/forward
- **Kiosk mode**: `?kiosk=1` for TV/digital signage display (32" optimized, grid/list toggle, live clock, staleness indicator)
- **Glossary search**: Real-time filter on 38 beer terms
- **Beer style encyclopedia**: 14 styles with expandable detail cards (EBC, serving temp, glass, food pairing)
- **PWA**: Service worker, offline page, install prompt
- **CSVWorkerManager**: Web Worker CSV parser, instantiated but unused (main thread parses)

### Styling

Tailwind theme defined in `styles/tailwind.css` (`@theme`) with two palettes; `primary` aliases `tiger`:
- **tiger**: orange shades (`tiger-400`, `tiger-500`, etc.) — primary accent, base #f08c0f
- **brew**: brown shades (`brew-300`, `brew-500`, `brew-950`, etc.) — backgrounds/text, base #958757

`static/css/style.css` has custom effects: glass morphism, hero gradients, beer card animations, shimmer loading skeleton, dark map filter, kiosk mode (TV-optimized with 1920px+ and 3840px+ breakpoints).

### Mobile First & Responsive Design

**ENFORCED**: All UI must be mobile-first and fully responsive.

- Write Tailwind classes mobile-first: base styles for mobile, then `sm:`, `md:`, `lg:`, `xl:` breakpoints
- Test all layouts at 320px, 768px, 1024px, 1440px, and 1920px widths
- Touch targets must be at least 44x44px on mobile
- No horizontal scroll on any viewport
- Images must use responsive sizing (`w-full`, `object-cover`, `aspect-*`)
- Navigation: accordion menu below `lg` (`lg:hidden`), horizontal bar from `lg` (`hidden lg:flex`)
- Contrast: WCAG AA (muted text `brew-400`+, white text on `tiger-700`+); enforced by
  `tests/responsive.spec.ts` (axe, 44px targets, no horizontal scroll, one-row header)
- Grid layouts: single column on mobile, multi-column on larger screens (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`)

### Shared Navbar & Footer

**ENFORCED**: Navbar and footer are defined once in `templates/base.html` and inherited by all pages.

- **Do NOT duplicate** navbar or footer HTML in individual page templates
- `index.html` overrides `{% block navbar %}` to empty because it has its own dynamic navbar (with Alpine.js `navItems` and scroll tracking) inside `{% block body %}`
- `admin.html` and `kiosk.html` override both blocks to empty (they have their own headers)
- All other pages (glosar, privacy) inherit base.html's navbar and footer automatically
- When adding/removing nav items, update **both** base.html (static links) and app.js `navItems` (dynamic)

### Template Block Override Rules

**ENFORCED**: Every template extending `base.html` must follow this pattern:

| Block | index.html | admin.html | glosar/*.html | privacy.html | Default |
|-------|-----------|------------|---------------|-------------|---------|
| `navbar` | empty (own nav in body) | empty (own header) | inherit | inherit | shared nav |
| `footer` | inherit | empty | inherit | inherit | shared footer |
| `body_tag` | inherit (app() + x-cloak) | custom (no x-data) | custom (filter only) | custom (no x-data) | app() + x-cloak |
| `app_script` | inherit (app.js) | empty (admin.js) | empty | empty | app.js |
| `analytics` | inherit (GA4) | empty (staff-only) | inherit | inherit | GA4 + consent banner |

- **Never** create inline `<nav>` or `<footer>` elements inside `{% block body %}` — use the shared blocks
- **Always** use `{{ config.base_url | safe }}` (with `| safe` filter) for URL references
- Pages that don't need `app.js` **must** override `{% block app_script %}{% endblock %}`
- Subpages should use breadcrumbs inside `<main class="pt-24">` for consistent spacing below fixed navbar

### Firebase Data Integration

Events, food menu, and photos are stored in Firebase Firestore (project: `u-tygra`). Firestore rules allow public read, authenticated write.

- Main site loads data via `loadFirebaseData()` in app.js (no auth required)
- Admin panel (`/admin/`) provides CRUD interface with Google auth
- Seed script: `scripts/seed-firebase.mjs` — paste in admin console to populate
- Events display in `#aktuality` section, filtered to recent/upcoming (7 days back + future)
- Food/drink items in Firestore override hardcoded `foodItems`/`drinkItems` when available

### Configuration

`zola.toml` holds all business data accessible in templates via `config.extra.*` — address, phones, company info (ICO, bank account), Google Sheets IDs, GA4 tracking ID.

## Czech Diacritics

All user-facing text MUST use proper Czech diacritics (hacky, carky):
- Domů, Na čepu, Jídlo, Salónek, Kontakt
- Světlý ležák, Tmavý ležák, Pšeničné, Nefiltrované
- Žatecký chmel, Řemeslné pivo

In JavaScript write the characters directly as UTF-8 (ě, š, č, ř, ž, ...); `\uXXXX` escapes in `static/js/*.js` are refused by the pre-commit hook (rule `project.czech-utf8-diacritics`).

## Dual Deployment

Two parallel pipelines deploy on push to main:
- **GitHub Pages** (`.github/workflows/pages.yml`): sed-rewrites `base_url` from GitLab to `https://korczis.github.io/u-tygra` at build time
- **GitLab Pages** (`.gitlab-ci.yml`): uses `base_url` from `zola.toml` as-is (`https://korczis.gitlab.io/u-tygra`)

**Important**: `base_url` in `zola.toml` targets GitLab Pages. The GitHub workflow rewrites it with `sed`. If you change the URL format in `zola.toml`, also update the sed pattern in `.github/workflows/pages.yml`.

AIAD Quality Gates pipeline (`.github/workflows/aiad-integration.yml`) runs quality checks but does NOT deploy (deployment is handled by `pages.yml`).

## AIAD Ecosystem

The project uses an AIAD (AI-Augmented Development) framework:

### Agents
- **AIAD agents** (`.aiad/agents/`): build-orchestrator, content-validator, docs-analyzer, google-sheets-sync, link-integrity-checker, quality-gate-sentinel
- **Claude Code agents** (`.claude/agents/`): commit-coordinator, deploy-manager, code-reviewer, content-manager, session-tracker

### Commands
- `.aiad/commands/content-analyze` — Content structure analysis
- `.aiad/commands/test-links` — Comprehensive link integrity testing (external + internal + data)

### Quality Gates
- Pre-commit hook (`.githooks/pre-commit`): Zola check, UTF-8 encoding validation, secrets detection
- CI pipeline: Content validation, build, HTML/SEO/a11y checks, link integrity

### Quick Reference
```bash
make aiad-status           # Ecosystem overview
make aiad-agents           # List agents
make aiad-commands         # List commands
```

<!-- majordomus:begin 0aa06a4fe2ae f2d9a1017395dba3 -->
# CLAUDE.md

Claude Code bootstrap. The repository's provider-neutral AI context lives under
[`.ai/`](.ai/); nothing specific to Claude is needed here.

Read `README.md`, then [`.ai/README.md`](.ai/README.md), and follow its
discovery protocol: the effective rules under `.ai/repo/rules/` with their
dependencies, the workflows and knowledge the task needs, and never `.ai/local/`.

Before working under a path, run `majordomus context resolve <path>` (or read the
`README.md` chain from `.ai/` down to that directory): each document adds to its
ancestors and the nearest one does not replace them. A provider's own nested-file
loading is an optimisation; the Majordomus resolution is what applies.

This repository is supervised by Majordomus. Run `majordomus context` before working;
the task lifecycle is `.ai/repo/workflows/task-lifecycle.md`; the default profile is
`implementation`. `AGENTS.md` carries the same bootstrap for every
other worker, and a rule that exists in one of these files and not in `.ai/` is a bug.

Linked git worktrees of this repository live at `<repository>-wt/<branch>` — the primary
checkout's sibling named with `-wt`, then the branch name with its hierarchy kept — derived
from git and never chosen or registered; the primary checkout hosts the trunk. Before
implementing, run `majordomus worktree` to see which branch and worktree you are in and
whether that is where the branch belongs; start new work with `majordomus worktree create
<branch>` and continue in the path it prints; bring a misplaced worktree home with
`majordomus worktree migrate` rather than continuing where you are. `majordomus worktree
guard` refuses a feature branch committed elsewhere wherever the pre-commit hook asks it;
the policy's `enforcement` says whether it does, and `majordomus doctor` proves the wiring.
<!-- majordomus:end -->
