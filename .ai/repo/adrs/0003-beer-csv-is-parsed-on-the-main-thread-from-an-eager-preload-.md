---
schema: adr/v1
id: adr-0003
kind: adr
title: Beer CSV is parsed on the main thread from an eager preload; the Web Worker parser is a mirrored fallback off the load path
status: proposed
date: 2026-11-30
tags:
  - data
  - performance
related:
  - rule:project.beer-data-contract
  - file:static/js/app.js
  - file:static/js/csv-worker.js
provenance:
  origin: extracted
  derived_from:
    - commit:db5242f4d2e2f5caab02664c145638bf3388cd74
    - commit:a167bd4c3e7324f785a94778ce8f9c38f0eedd57
    - commit:05fc5b1a73d8f4ff23727fa89e491544972cdc79
    - commit:7b10f5c29afcd9977453e8a7836be4e97d11b588
    - file:static/js/csv-worker.js
---

# 3. Beer CSV is parsed on the main thread from an eager preload; the Web Worker parser is a mirrored fallback off the load path

## Context

The PWA work of 2026-01-29 (db5242f) moved CSV parsing into a Web Worker
(`static/js/csv-worker.js`, driven by `CSVWorkerManager` in `app.js`) for interaction latency.
On 2026-03-21 the beer menu was repeatedly empty on GitHub Pages. Three commits record the causes:

- a167bd4: the worker could hang on the `/u-tygra/` subpath with its promise never settling; a
  3-second `Promise.race` timeout and an `onerror` handler were added, both falling back to
  `parseCSVFallback()` on the main thread.
- 05fc5b1: Alpine.js evaluated `x-data="app()"` before `app.js` had defined `app()`; `app.js` is
  now loaded synchronously before the deferred Alpine script.
- 7b10f5c: "Adopted the reliable data loading pattern from pivniceutygra.cz": `app.js` starts
  `fetch(SHEETS_CSV_URL)` as soon as it loads, parses with the main-thread `parseBeerCSV()` and
  stores the result in `window.__BEER_DATA__`, which `refreshBeerData()` uses on first render;
  later refreshes also parse on the main thread.

## Decision

- The beer menu is parsed on the main thread by `parseBeerCSV()`, starting from an eager preload
  that runs before Alpine initialises (skipped on `/admin`, `/ochrana-udaju` and `/glosar`).
- `csv-worker.js` and `CSVWorkerManager` (with `parseCSVFallback()`) remain in the code and must
  parse identically, but no call site invokes `csvWorker.parseCSV()`: the worker is not on the
  load path.

## Alternatives rejected

- Worker-first parsing with a timeout: shipped in a167bd4 and replaced the same day by 7b10f5c,
  because the payload (at most 12 rows) gains nothing from a worker and the worker was the
  failure.

## Consequences

- The same column logic exists in five places: `parseCSVData()` in `csv-worker.js`,
  `parseCSVFallback()` and `parseBeerCSV()` in `app.js`, and the ES5 copies in
  `templates/kiosk.html` and `templates/vyveska.html`. Only `parseBeerCSV()` and the ES5 copies
  deduplicate. `project.beer-data-contract` names the first two; a change to the mapping has to be
  made in all five.
- Removing the worker, or wiring it back in, is an open choice this record does not make.
