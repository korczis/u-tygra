---
schema: knowledge/v1
id: brewery-registry-procedure
kind: knowledge
class: convention
title: "A new brewery goes into breweryUrls, breweryIcons and test-links BREWERY_URLS in one change, keyed by lower-case name"
description: "When a brewery that is not yet known appears on tap, or a brewery link or icon is wrong."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - data
  - beer-menu
  - procedure
provenance:
  origin: authored
  derived_from:
    - file:static/js/app.js
    - file:.aiad/commands/test-links
    - file:docs/brewery-icon-system.md
    - file:styles/tailwind.css
    - file:templates/index.html
relations:
  - type: relates_to
    target: knowledge:beer-menu-data-flow
---

# Adding a brewery

The brewery name comes from the `pivovar` column of the beer sheet. The home page turns it into
a link and an icon through two lookup tables in `static/js/app.js`.

## Steps

1. `breweryUrls`: add `'<name in lower case>': '<https URL of the brewery>'`.
2. `breweryIcons`: add the same key with one category: `czech-traditional`, `craft-brewery`,
   `moravian`, `international` or `historical` (definitions in `docs/brewery-icon-system.md`).
3. `.aiad/commands/test-links`: add the URL to the `BREWERY_URLS` array.
4. `make test-links-external` to prove the URL answers.

## How the lookup behaves

- `breweryUrl(name)` and `breweryIcon(name)` lower-case and trim the sheet value, try an exact
  key, then the first key where either string contains the other. A short key can therefore
  capture an unrelated brewery whose name contains it; prefer the full name as the key.
- An unknown brewery gets no link and the `czech-traditional` icon.
- The icon is `static/img/brewery-icons.svg#icon-<category>`; its colour class is built at run
  time (`'text-' + color + '-400'`), which is why `styles/tailwind.css` safelists
  `text-{yellow,orange,blue,purple,green}-400` with `@source inline(...)`. A new category needs a
  symbol in the sprite, a colour in `breweryIconColor()` and the safelist.

## State at dc15234

`breweryIcons` has 29 keys, `breweryUrls` 28 and `BREWERY_URLS` 28 URLs; `gambrinus` has an
icon but no URL. The display pages (`/kiosk/`, `/vyveska/`) do not use either table.
