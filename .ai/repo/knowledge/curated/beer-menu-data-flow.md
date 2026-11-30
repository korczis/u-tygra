---
schema: knowledge/v1
id: beer-menu-data-flow
kind: knowledge
class: fact
title: "The beer list is fetched from a published Sheets CSV and parsed on the main thread by parseBeerCSV(); the same mapping is copied in five places"
description: "Before changing the menu columns, the spreadsheet, the parser or anything that renders liveBeers."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - data
  - google-sheets
  - beer-menu
provenance:
  origin: authored
  derived_from:
    - file:static/js/app.js
    - file:static/js/csv-worker.js
    - file:templates/kiosk.html
    - file:templates/vyveska.html
    - file:zola.toml
    - commit:7b10f5c29afcd9977453e8a7836be4e97d11b588
    - commit:a167bd4c3e7324f785a94778ce8f9c38f0eedd57
    - commit:17433223f440b8d407416ef04f2bc57a727ef26b
    - commit:8aeb58e00bf6f45806c3c557b947fd491d3d6f96
relations:
  - type: documents
    target: adr:adr-0002
  - type: documents
    target: adr:adr-0003
  - type: contradicts
    target: rule:project.beer-data-contract
---

# The beer list comes from a published Sheets CSV, parsed on the main thread

## Flow as the code runs it

```text
app.js loads (before Alpine)
  -> fetch(SHEETS_CSV_URL) -> parseBeerCSV() -> window.__BEER_DATA__      (eager preload)
Alpine init -> app().init() -> refreshBeerData()
  -> first call uses window.__BEER_DATA__, later calls fetchBeerData() -> parseBeerCSV()
  -> liveBeers[] + announcement
```

The preload is skipped on paths matching `/admin`, `/ochrana-udaju` and `/glosar`.
`CSVWorkerManager` (Web Worker `static/js/csv-worker.js`, 3 s timeout, `parseCSVFallback()`) is
instantiated as `csvWorker` but nothing calls `csvWorker.parseCSV()` since 7b10f5c. Rule
`project.beer-data-contract` v2 and `.claude/CLAUDE.md` describe the main-thread path and keep the
worker copies in step until they are removed.

## CSV mapping

- Row 1, columns C to F (indices 2 to 5): the announcement, joined with spaces.
- Header row: the first line containing `pivo`, `pivovar` or `název` (case-insensitive).
- Header names normalise by substring: `pivovar` -> `pivovar`; `název`/`name` -> `nazev`;
  `styl`/`style` -> `styl` (matches `beerStyles[].id`); `alk` or `%` -> `abv`; `ibu` -> `ibu`;
  `cena`/`price` -> `cena` (CZK). Any other header is kept lower-cased.
- A row with neither brewery nor name is skipped; at most 12 beers are read.
- `parseBeerCSV()` and the ES5 display copies deduplicate by `pivovar|nazev` lower-cased;
  `parseCSVData()` (worker) and `parseCSVFallback()` do not.

## The five copies

`parseCSVData()` in `csv-worker.js`; `parseCSVFallback()` and `parseBeerCSV()` in `app.js`; the
inline ES5 parsers in `templates/kiosk.html` and `templates/vyveska.html`. A mapping change goes
into all five.

## The URLs

The published CSV URLs are literals: `SHEETS_CSV_URL`, `DRINKS_CSV_URL`, `FOOD_CSV_URL` at the
top of `app.js`, and `CSV_URL` in both display templates. `zola.toml` carries `extra.sheets_id`,
`extra.sheets_gid`, `extra.drinks_gid` and `extra.food_gid` with the same values, but no template
reads them.

## Drinks and food

- Drinks (`DRINKS_CSV_URL`, 1743322): columns Kategorie, Název, Cena; each category becomes a
  tab next to the food tabs.
- Food (`FOOD_CSV_URL`, 8aeb58e): columns read by position, A to F: Aktuální?, Množství,
  Kategorie, Název, Cena, Alergeny; only rows with `x` in column A are shown, rows without a name
  are skipped, an empty category carries the previous one forward, and a price such as `125,-`
  is read as 125. Both are parsed by `parseMenuCsvRow` in `app.js`.

## Checking it

`make test-links-data` fetches the endpoint and validates the data; the Playwright specs
`tests/main-page.spec.ts` and `tests/kiosk-standalone.spec.ts` render it.
