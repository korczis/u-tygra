---
schema: adr/v1
id: adr-0009
kind: adr
title: A service worker makes the site an installable PWA with an offline page, invalidated by renaming its cache
status: proposed
date: 2026-11-30
tags:
  - pwa
  - offline
related:
  - file:static/js/sw.js
  - file:static/offline.html
  - file:static/site.webmanifest
  - test:tests/pwa.spec.ts
provenance:
  origin: extracted
  derived_from:
    - commit:1a55a6b8cef062c33e89e6617e174afe870ad64a
    - commit:db5242f4d2e2f5caab02664c145638bf3388cd74
    - commit:f66e36ef4e65316318eac100a8b550426592b1de
    - commit:cf23dfad562955480ed723d2bbc7d6b7c47429ef
    - commit:49ebf98a26e1da4c1581efb9db8dacfe4ece4124
    - commit:bee21936b948f2f85afcf13b14f820b4672b90d5
    - file:static/js/sw.js
---

# 9. A service worker makes the site an installable PWA with an offline page, invalidated by renaming its cache

## Context

A favicon set and web manifest came first (1a55a6b); the PWA work of 2026-01-29 (db5242f) added
`static/js/sw.js`, `static/offline.html` and install and update prompts. Stale cached pages and
scripts then caused errors more than once on 2026-03-21, each fixed by renaming the cache
(f66e36e, 5ac7836, 847bc46, 66735f0, 49ebf98, eddad17). cf23dfa made the worker serve the
offline page on network failure. On this branch bee2193 made `offline.html` subpath-safe.

## Decision

- `sw.js` precaches the core assets, serves static assets cache-first and HTML and the Google
  Sheets CSV network-first, and falls back to `offline.html` when the network fails.
- The cache is versioned by name (`CACHE_NAME`, `u-tygra-v9.1.0` at the time of writing); the
  activate handler deletes every other cache, and `skipWaiting()` activates a new worker at once.
- A change that must reach returning visitors immediately renames the cache in the same commit.
- `static/offline.html` uses only relative URLs and an inline style fallback, because Zola copies
  `static/` verbatim and the site lives under a subpath.

## Alternatives rejected

None is recorded.

## Consequences

- As deployed, the worker is registered from `/js/sw.js`, so its scope is `/u-tygra/js/` and it
  controls no page (measured in production on 2026-11-30): none of the behaviour above reaches
  visitors, and the cache renames changed nothing. Serving it from the site root would switch it
  on for every visitor and is a change of its own (`knowledge/curated/gotchas.md`).
- Forgetting the cache rename would ship a fix that returning visitors do not see, once the
  worker controls pages.
- `tests/template-consistency.sh` refuses root-absolute asset URLs in `static/*.html`.
