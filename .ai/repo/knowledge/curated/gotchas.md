---
schema: knowledge/v1
id: gotchas
kind: knowledge
class: lesson
title: "Most outages here came from load order, the /u-tygra/ subpath, stale service-worker caches, the CSP and old TV browsers"
description: "Before changing script loading, asset URLs, the CSP, the service worker or display code; and when a fix seems not to reach users."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - lessons
  - debugging
provenance:
  origin: authored
  derived_from:
    - commit:05fc5b1a73d8f4ff23727fa89e491544972cdc79
    - commit:6763364dfef62faa36f71813a530e1cc63b3699c
    - commit:a167bd4c3e7324f785a94778ce8f9c38f0eedd57
    - commit:bee21936b948f2f85afcf13b14f820b4672b90d5
    - commit:5ac78365fcd0b3351fb61048e15591a9b4df3024
    - commit:49ebf98a26e1da4c1581efb9db8dacfe4ece4124
    - commit:439ea082f8f9f408b0621a5666a4b3f5df24ab59
    - commit:5999aca0357f107c0248399ca9ff2d8f12ff4cfe
    - commit:e1f42886c7ec6870be440c89e4ab8e1ffc66cd19
    - commit:655147159e31d4eda511666fb5559267cc42d5b3
    - commit:3c0208265dad8932e3d30bcaa109227d2233ac92
    - commit:7a80fcd8e458c453c428e43d92f9cd1ca128f496
    - commit:a8d0dd7e8499bd470c08cb062d8db71b4bac8bb7
    - commit:59b39cbc763305892a473b2164b789c1a544c63e
---

# What broke, and what holds

## Script order

Alpine scans the DOM as soon as it loads; if `app.js` is not already defined, `x-data="app()"`
is an empty component and the beer menu stays empty (05fc5b1). `app.js` loads synchronously
before the deferred Alpine script. A body with `x-cloak` but no `x-data` stays hidden forever
(a8d0dd7, admin page).

## The subpath

Both hosts serve the site under `/u-tygra/`. Root-absolute URLs 404 there: use `get_url()` or
`config.base_url | safe` in templates (6763364) and `window.BASE_URL` in scripts. Files in
`static/` are copied verbatim and get no templating, so they need relative URLs (bee2193); the
worker path in `CSVWorkerManager` is built from `BASE_URL` for the same reason (a167bd4).

## Stale caches

The service worker is registered from `/js/sw.js`, so its scope is `/u-tygra/js/` and it
controls no page: measured in Chromium against production on 2026-11-30
(`navigator.serviceWorker.getRegistrations()` scope `.../u-tygra/js/`, `controller` null). The
`CACHE_NAME` bumps in the history (six on 2026-03-21, for example 5ac7836, 49ebf98) therefore
changed nothing for visitors; stale assets come from the browser's HTTP cache. Moving the file
to the site root would switch on its cache-first strategy for every visitor: do that as its own
change, with a test that a deploy reaches a returning visitor.

## The CSP

`templates/base.html` carries the Content Security Policy as a meta tag. Every new origin needs
an entry: the Sheets CSV redirect target (439ea08), Google sign-in on `apis.google.com`
(5999aca), the Maps iframe in `frame-src` (e1f4288). After a CSP change, rename the cache too
(49ebf98).

## Old browsers

TV browsers reject dynamic `import()` (6551471) and optional chaining (3c02082, 5ac7836); the
display templates stay ES5 (adr-0008).

## Escaping

`sanitizeText()` once HTML-escaped `/`, and Alpine's `x-text` showed `&#x2F;` literally in
prices (7a80fcd). Text rendered with `x-text` or `textContent` needs no HTML escaping; escape
only where `innerHTML` is used.

## Tailwind build

Since 59b39cb the CSS is compiled ahead of time. A new utility class in a template or a script
does nothing until `npm run build:css` runs and `static/css/tailwind.css` is committed; a class
assembled from strings at run time also needs a safelist entry in `styles/tailwind.css`.

## Documentation that disagrees with the code

`.claude/CLAUDE.md`, the README and the rule `project.beer-data-contract` describe the Web Worker
as the beer parsing path and the `zola.toml` Sheets keys as configuration; the code parses on the
main thread and hard-codes the URLs (`beer-menu-data-flow`). The README's kiosk refresh
intervals are also stale (`kiosk-operations`). Trust the code, then fix the document.
