---
schema: adr/v1
id: adr-0008
kind: adr
title: Full-screen displays are standalone ES5 pages that run without Alpine and do not extend base.html
status: proposed
date: 2026-11-30
tags:
  - kiosk
  - compatibility
related:
  - file:templates/kiosk.html
  - file:templates/vyveska.html
  - file:.aiad/doctrine/kiosk-fortress.doctrine.md
  - test:tests/kiosk-standalone.spec.ts
  - test:tests/kiosk.spec.ts
provenance:
  origin: extracted
  derived_from:
    - commit:17ce07012775a9937c17e8ada9e43ca90dac6d3f
    - commit:d76d583c772b3c66c268240c06c8420d8320f638
    - commit:7e1afccd69222f1887358abd43200f21a7b0316f
    - commit:0e229c8c195cb2b86f87bf29b5b77ed2492fff20
    - commit:43e31bd406bba2f9acc59c4436d4ba60877179ed
    - commit:c8b77734102f2a41c50232f59ef9fc35231790b5
    - commit:655147159e31d4eda511666fb5559267cc42d5b3
    - commit:acdda7311c5f7ab53a0ed46b2aef9bd4da0176bf
    - file:templates/vyveska.html
---

# 8. Full-screen displays are standalone ES5 pages that run without Alpine and do not extend base.html

## Context

The pub shows the tap list on TVs. The first display was a `?kiosk=1` mode of the Alpine home
page (17ce070), later hardened under the Kiosk Fortress doctrine (d76d583). On 2026-03-21 a
separate `/vyveska/` page was written for old Smart TVs (JVC, Samsung Tizen, LG webOS) with no
ES6 at all: `var`, `function`, string concatenation, `XMLHttpRequest`, no Alpine (7e1afcc). The
same template then replaced the Alpine `/kiosk/` page (0e229c8, 43e31bd), and `/vyveska/` was
restored as a second route (c8b7773). Firebase events reached the kiosk ticker through the
compat SDK because dynamic `import()` is a syntax error on those browsers (6551471); a review
pass made the kiosk ES5-clean and race-free (acdda73).

## Decision

- `/kiosk/` (`templates/kiosk.html`) and `/vyveska/` (`templates/vyveska.html`) are standalone
  templates: they do not extend `base.html`, load no Alpine and use ES5 only.
- Both fetch the beer CSV with `XMLHttpRequest` and parse it with their own ES5 copy of the
  mapping; a failed refresh keeps the last render (`/kiosk/` also shows a staleness indicator
  after an 8 s request timeout or a non-200 answer).
- `/kiosk/` refreshes every 10 s and adds a glossary overlay (from `/glosar-data/`), a ticker of
  self-promotions (`static/js/promos.js`) and Firebase events loaded with the compat SDK.
  `/vyveska/` is the plain board, refreshing every 90 s.
- `?kiosk=1` on the home page remains an Alpine kiosk mode for modern browsers.
- Since a4b5c51 (this branch) both pages carry a hidden Flowbite Pro staff shell (adr-0011).

## Alternatives rejected

- The Alpine `kioskApp()` page as the only display: replaced in 0e229c8 because TV browsers could
  not run it.

## Consequences

- Any ES6 syntax in these templates blanks the board on the target TVs; dynamic `import()` is the
  recorded case.
- The CSV parser exists here twice more (adr-0003).
- Display behaviour is tuned by URL parameters (`?dynamic=false`, `?interval=`, `?duration=`,
  `?shell=1`) rather than settings.
