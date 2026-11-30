---
schema: feature/v1
id: installable-offline-site
kind: feature
title: Install the site as an app and keep it usable offline
short_title: Installable app
headline: Regulars can add the pub to their home screen, and the site still opens with a friendly page when the connection drops.
summary: A web manifest with shortcuts and icons and a service worker that precaches core assets, serves HTML and the menu network-first and falls back to an offline page.
status: stable
weight: 70
adrs:
  - adr-0009
docs:
  - README.md
tags:
  - pwa
  - offline
---

## What it does

- Declares the app in `static/site.webmanifest` (name, colours, icons, shortcuts).
- Registers `static/js/sw.js`, which precaches core assets, serves static assets cache-first and
  pages and the menu sheet network-first, and falls back to `static/offline.html`.
- Offers an install button when the browser raises its install prompt.

## What it does not do

- No push notifications and no background sync: `sw.js` has `push` and `sync` handlers, but no
  page subscribes to push or registers a sync, so neither fires.
- No offline copy of the menu beyond what the browser cached on an earlier visit.
