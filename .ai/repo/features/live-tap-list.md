---
schema: feature/v1
id: live-tap-list
kind: feature
title: See what is on tap right now
short_title: Live tap list
headline: The beers on the website are the beers in the taps, updated the moment staff edit the spreadsheet.
summary: The home page's Na čepu section fetches the published beer sheet, parses it in the browser and shows each beer with brewery link, style, ABV, IBU and price, plus the announcement line.
status: stable
weight: 10
featured: true
adrs:
  - adr-0002
  - adr-0003
rules:
  - project.beer-data-contract
docs:
  - README.md
  - docs/brewery-icon-system.md
related:
  - tv-tap-board
  - food-and-drink-menu
tags:
  - beer-menu
  - google-sheets
---

## What it does

- Fetches the published beer sheet as soon as `static/js/app.js` loads, parses it with
  `parseBeerCSV()` and renders up to 12 beers, deduplicated by brewery and name, in
  `templates/index.html` (`#na-cepu`).
- Shows the announcement from row 1 of the sheet above the list.
- Links each brewery and gives it an icon from the registry in `app.js`
  (curated note `brewery-registry-procedure`).

## What it does not do

- It keeps no copy of the menu: when Google is unreachable the list is empty on a first visit.
- It does not read the sheet id from `zola.toml`; the URL is a literal in `app.js`
  (curated note `beer-menu-data-flow`).
