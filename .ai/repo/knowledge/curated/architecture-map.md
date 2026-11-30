---
schema: knowledge/v1
id: architecture-map
kind: knowledge
class: fact
title: "The site is one Zola build of seven routes; app.js drives the home page, standalone ES5 templates drive the TV displays"
description: "When locating the file that owns a page, a behaviour or a piece of data before changing it."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - architecture
  - orientation
provenance:
  origin: authored
  derived_from:
    - file:zola.toml
    - file:templates/base.html
    - file:static/js/app.js
    - file:templates/kiosk.html
    - file:templates/vyveska.html
    - file:static/js/admin.js
    - commit:59b39cbc763305892a473b2164b789c1a544c63e
relations:
  - type: relates_to
    target: knowledge:beer-menu-data-flow
  - type: relates_to
    target: knowledge:firebase-data-model
---

# The site is one Zola build of seven routes

Measured on `feature/flowbite-pro-ui` at dc15234. Count again before relying on a number.

## Routes

| route | template | script | data |
|---|---|---|---|
| `/` | `templates/index.html` (extends `base.html`) | `static/js/app.js`, `x-data="app()"` | Sheets CSV (beer, drinks, food), Firestore (events, photos) |
| `/?kiosk=1` | same page, kiosk mode in `app.js` | `app.js` (10 s refresh, Wake Lock, reload every 6 h) | Sheets CSV |
| `/aktuality/` | `templates/aktuality.html` | inline script, hash-routed event detail (`#<slug>`) | Firestore `events` |
| `/glosar/`, `/glosar/<term>/` | `templates/glosar/list.html`, `page.html` | inline Alpine filter, no `app.js` | `content/glosar/*.md` |
| `/glosar-data/` | `templates/glosar-json.html` | none (JSON array) | `content/glosar/*.md` |
| `/kiosk/` | `templates/kiosk.html` (standalone) | inline ES5, `static/js/promos.js`, `display-shell.js`, vendored Flowbite JS | Sheets CSV, `/glosar-data/`, Firestore `events` (compat SDK) |
| `/vyveska/` | `templates/vyveska.html` (standalone) | inline ES5, `display-shell.js`, vendored Flowbite JS | Sheets CSV |
| `/admin/` | `templates/admin.html` (hidden, `content/admin.md`) | `static/js/admin.js` | Firestore read/write, Google sign-in |
| `/ochrana-udaju/` | `templates/privacy.html` | none | `zola.toml` `[extra]` |

`templates/404.html` and `static/offline.html` are the error and offline pages.

## Where things live

- Business data (name, address, phones, company, bank, opening hours, GA4 id): `zola.toml`
  `[extra]`, read as `config.extra.*`. The Sheets keys there are documentation only
  (see `beer-menu-data-flow`).
- Static tables in `app.js`: `breweryUrls`, `breweryIcons`, `beerStyles`, `glossary`,
  `didYouKnow`, `hours`, `navItems`, the `CharlieAnalytics` GA4 tracker. Lazy-loaded analytics
  extras: `static/js/charlie-*.js`, only when `gtag` exists (e51fbec).
- Styling: `styles/tailwind.css` (source) built into `static/css/tailwind.css` (committed), plus
  `static/css/style.css` for effects, kiosk and glossary typography.
- Service worker: `static/js/sw.js`; manifest `static/site.webmanifest`.
- Firebase: `firebase.json`, `.firebaserc`, `firestore.rules`, `storage.rules`.
  `dataconnect/` is an unused scaffold.
- Shared template pieces: `templates/partials/` (breadcrumbs, the display shell),
  `templates/shortcodes/` (`note`, `warning`).
- Legacy AI tooling: `.aiad/` (doctrines, `commands/test-links`), `.claude/agents/`.

## Block inheritance

`base.html` owns navbar, footer, CSP, fonts, Alpine and the `app_script`, `body_tag` and
`preloads` blocks; the override table is in `.claude/CLAUDE.md` and in the rule
`project.shared-navbar-footer` (adr-0007). `kiosk.html` and `vyveska.html` do not extend it
(adr-0008).
