---
schema: adr/v1
id: adr-0006
kind: adr
title: The home page is one Alpine.js component with hash navigation and per-section meta tags
status: proposed
date: 2026-11-30
tags:
  - ui
  - alpine
related:
  - file:static/js/app.js
  - file:templates/index.html
  - file:templates/base.html
  - test:tests/main-page.spec.ts
provenance:
  origin: extracted
  derived_from:
    - commit:cb27e45f761c012c64289aea30b0f650300f6a30
    - commit:3c4b0912a2a5fb881f7c5da867541b38bb641114
    - commit:05fc5b1a73d8f4ff23727fa89e491544972cdc79
    - commit:176c661a9e200491e0e86d7961e48ef41d6e0069
    - commit:0be3d29ff6a290c4996b00ed65654434c3c9bb84
    - file:static/js/app.js
---

# 6. The home page is one Alpine.js component with hash navigation and per-section meta tags

## Context

The site was built with Alpine.js from the first commit (cb27e45). The home page grew into one
long page of sections (`home`, `aktuality`, `o-nas`, `na-cepu`, `jidlo`, `salonek`, `rezervace`,
`galerie`, `kontakt` in `templates/index.html`; the restructure is 0be3d29). On 2026-03-21
scroll-snap, dynamic Open Graph tags and bookmarkable URLs were added (3c4b091), and Alpine was
upgraded to 3.15.8 (176c661).

## Decision

- `templates/index.html` renders one Alpine component, `x-data="app()"`, defined in
  `static/js/app.js` together with the static data tables (beer styles, glossary excerpts,
  brewery registry, opening hours, `navItems`).
- Navigation is by section hash. The active section updates the URL with
  `history.replaceState`, a `hashchange` listener handles back and forward, and
  `updateSectionMeta()` rewrites the title and the Open Graph and Twitter tags from the
  section's `navItems` entry.
- `app.js` is loaded synchronously before the deferred Alpine script, so `app()` exists when
  Alpine scans the DOM (05fc5b1). Alpine and its plugins come from jsDelivr pinned to 3.15.8.
- Pages that do not need `app.js` override `{% block app_script %}` to empty (adr-0007).

## Alternatives rejected

None is recorded; Alpine was the interactive layer from the first commit.

## Consequences

- Adding a section means a `<section id>` in `index.html`, an entry in `navItems` and a link in
  the static navbar of `base.html`.
- `app.js` is the largest script on the site (about 2000 lines); glossary, admin and privacy
  pages skip it (1b0225d).
- Loading `app.js` after Alpine reproduces the empty-menu failure of 2026-03-21.
