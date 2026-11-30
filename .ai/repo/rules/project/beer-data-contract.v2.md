---
id: project.beer-data-contract
version: 1
kind: rule
title: The live beer data path keeps its two parsers and its brewery registry in step
description: csv-worker.js and CSVWorkerManager.parseCSVFallback parse the Google Sheets CSV identically; a new brewery is added to breweryUrls, breweryIcons and the test-links BREWERY_URLS together.
statement: Change the CSV parsing in static/js/csv-worker.js and parseCSVFallback in static/js/app.js together so both produce the same result, and add every brewery to breweryUrls, breweryIcons and .aiad/commands/test-links BREWERY_URLS in the same change.
status: active
class: blocking
depends_on: []
tags: [data, google-sheets, beer-menu]
---

# Rationale

The menu on tap is the page's reason to exist. The worker and its main-thread fallback serve the
same users on different browsers: if they diverge, a guest sees a different menu depending on
whether Web Workers are available. A brewery missing from one table loses its link or icon.

# Required behaviour

- Google Sheets (published CSV, `extra.sheets_id` / `extra.sheets_gid` in `zola.toml`) ->
  `fetch()` in `app.js` -> `CSVWorkerManager` (`csv-worker.js`, fallback `parseCSVFallback()`)
  -> `liveBeers[]` + announcement.
- Column mapping: row 1 columns [2]-[5] are the announcement; beer rows use `pivovar`, `nazev`,
  `styl` (matches `beerStyles[].id`), `abv`, `cena` (CZK). Both parsers implement it identically.
- A new brewery: `breweryUrls` and `breweryIcons` in `app.js`, and its URL in `BREWERY_URLS`
  of `.aiad/commands/test-links`.

# Failure behaviour

A change touching one parser without the other, or a brewery in one table only, is refused in
review.

# Verification

```sh
make test-links-data
make test-links-external
```
