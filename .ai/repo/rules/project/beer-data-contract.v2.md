---
id: project.beer-data-contract
version: 2
kind: rule
title: Every copy of the beer CSV parser and the brewery registry change together
description: The Sheets CSV mapping lives in five parsers (parseBeerCSV, parseCSVFallback and parseCSVData in static/js, and the inline ES5 parsers of kiosk.html and vyveska.html); a mapping change updates all five, and a new brewery goes into breweryUrls, breweryIcons and the test-links BREWERY_URLS together.
statement: Apply every change to the beer CSV mapping to all five parsers (parseBeerCSV and parseCSVFallback in static/js/app.js, parseCSVData in static/js/csv-worker.js, and the inline parsers of templates/kiosk.html and templates/vyveska.html) in the same change, and add every brewery to breweryUrls, breweryIcons and .aiad/commands/test-links BREWERY_URLS in the same change.
status: active
class: blocking
depends_on: []
tags: [data, google-sheets, beer-menu]
---

# Rationale

The tap list is the page's reason to exist, and the same published Google Sheets CSV is parsed
in five places: guests on the home page, the TV board, the notice board and the two worker paths
must see the same beers. A brewery missing from one table loses its link or icon.

Version 2 corrects version 1, which named the Web Worker as the parsing path and asked only that
the worker and its fallback stay in step. The home page has parsed on the main thread with
`parseBeerCSV()` since 7b10f5c; `CSVWorkerManager` is instantiated and never called
(`.ai/repo/knowledge/curated/beer-menu-data-flow.md`). The worker copies stay in this rule until
they are removed, because a copy that drifts is the one somebody revives.

# Required behaviour

- Mapping: row 1 columns C-F (indices 2-5) are the announcement; the header row is the first
  containing `pivo`, `pivovar` or `název`; headers normalise to `pivovar`, `nazev`, `styl`
  (matches `beerStyles[].id`), `abv`, `ibu`, `cena` (CZK). All five parsers implement it alike.
- The CSV URLs are literals in `static/js/app.js` and both display templates; `zola.toml`
  `extra.sheets_*` keys carry the same values and are read by nothing. A URL change edits all.
- A new brewery: `breweryUrls` and `breweryIcons` in `app.js`, and its URL in `BREWERY_URLS` of
  `.aiad/commands/test-links`.

# Failure behaviour

A change touching one parser without the others, or a brewery in one table only, is refused in
review; the Playwright specs that render the list (`tests/main-page.spec.ts`,
`tests/kiosk-standalone.spec.ts`, `tests/display-shell.spec.ts`) catch a mapping that breaks.

# Verification

```sh
grep -n 'parseBeerCSV\|parseCSVFallback\|parseCSVData\|CSV_URL' static/js/*.js templates/*.html
make test-links-data
```
