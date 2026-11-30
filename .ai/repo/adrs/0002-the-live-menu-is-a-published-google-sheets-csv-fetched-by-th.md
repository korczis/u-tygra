---
schema: adr/v1
id: adr-0002
kind: adr
title: The live menu is a published Google Sheets CSV fetched by the browser
status: proposed
date: 2026-11-30
tags:
  - data
  - google-sheets
related:
  - rule:project.beer-data-contract
  - file:static/js/app.js
  - file:templates/kiosk.html
  - file:templates/vyveska.html
provenance:
  origin: extracted
  derived_from:
    - commit:cb27e45f761c012c64289aea30b0f650300f6a30
    - commit:439ea082f8f9f408b0621a5666a4b3f5df24ab59
    - commit:17433223f440b8d407416ef04f2bc57a727ef26b
    - commit:8aeb58e00bf6f45806c3c557b947fd491d3d6f96
    - file:static/js/app.js
---

# 2. The live menu is a published Google Sheets CSV fetched by the browser

## Context

What is on tap changes more often than anyone would rebuild a site. The first commit (cb27e45)
already listed "Google Sheets integration for live beer menu". Staff edit one spreadsheet; the
site reads it published to the web as CSV. On 2026-03-22 the same mechanism took over the drinks
list (1743322, sheet gid `extra.drinks_gid`, columns Kategorie/Název/Cena) and the food menu
(8aeb58e, sheet gid `extra.food_gid`, columns Aktuální?/Množství/Kategorie/Název/Cena/Alergeny,
only rows marked `x` shown), replacing the food CRUD that had been in the Firebase admin.

## Decision

- The beer list, the drinks list and the food menu are tabs of one published Google spreadsheet,
  fetched with `fetch()` (or `XMLHttpRequest` on the ES5 displays) as CSV at page run time.
- The beer CSV carries an announcement in row 1, columns C to F, and beer rows mapped by header
  name to `pivovar`, `nazev`, `styl`, `abv`, `ibu`, `cena`; at most 12 beers, deduplicated by
  brewery plus name.
- The site holds no copy of the menu; a change in the sheet reaches every page on its next fetch.
- The Content Security Policy allows the Google redirect target of the published CSV (439ea08).

## Alternatives rejected

- Food and drinks in Firestore, edited in the admin panel: built (fe52070, 0be3d29) and removed
  (1743322, 8aeb58e) in favour of the spreadsheet staff already edit.

## Consequences

- The published CSV URLs are hard-coded in three places: `SHEETS_CSV_URL`, `DRINKS_CSV_URL` and
  `FOOD_CSV_URL` in `static/js/app.js`, and `CSV_URL` in `templates/kiosk.html` and
  `templates/vyveska.html`. The `extra.sheets_id` / `*_gid` keys in `zola.toml` document them but
  no template reads them; changing the sheet means editing all of these.
- The site shows an empty or stale menu whenever Google is unreachable; the displays keep the last
  good render (adr-0008).
- `make test-links-data` checks that the endpoint answers with parseable data.
