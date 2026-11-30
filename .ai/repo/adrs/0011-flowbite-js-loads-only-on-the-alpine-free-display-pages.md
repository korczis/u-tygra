---
schema: adr/v1
id: adr-0011
kind: adr
title: Flowbite JS loads only on the Alpine-free display pages
status: proposed
date: 2026-11-30
tags:
  - ui
  - flowbite
  - kiosk
related:
  - file:.githooks/pre-commit
  - file:.aiad/doctrine/flowbite-first.doctrine.md
  - file:static/js/vendor/flowbite.min.js
  - file:templates/partials/display-shell.html
  - file:static/js/display-shell.js
  - test:tests/display-shell.spec.ts
provenance:
  origin: extracted
  derived_from:
    - commit:176c661a9e200491e0e86d7961e48ef41d6e0069
    - commit:c8b19e58d9b2acf8d5bbc36f0509e83275eec215
    - commit:657dbc6eb63e1dd3e373451029eda5a1905096df
    - commit:a4b5c51a24aa2985c2d566e6256590e9cb998955
    - file:.githooks/pre-commit
---

# 11. Flowbite JS loads only on the Alpine-free display pages

## Context

The Flowbite First doctrine (`.aiad/doctrine/flowbite-first.doctrine.md`, 176c661) kept
Flowbite's markup and CSS and removed Flowbite JS (then loaded from a CDN), because Flowbite JS
and Alpine.js would both manage interactive state on one page; c8b19e5 made the pre-commit hook
refuse any `flowbite.min.js` import. On 2026-10-29 (657dbc6) the owner decided that the
full-screen displays, which run no Alpine (adr-0008), get the Flowbite Pro shell driven by
Flowbite data attributes. a4b5c51 added that shell.

## Decision

- Flowbite JS is the pinned npm `flowbite` 4.0.2, copied by `npm run build:js` into
  `static/js/vendor/flowbite.min.js` with its MIT licence, and committed.
- Only `templates/kiosk.html` and `templates/vyveska.html` may load it, and only while they load
  no Alpine. The pre-commit hook refuses a staged template that breaks either condition.
- The display shell (`templates/partials/display-shell.html`, a navbar and a sidebar drawer) is
  hidden by an unlayered rule until `body.shell-open`; staff open it with `M` or `?shell=1`, and
  `Escape`, `M`, the close button or 60 s idle close it (`static/js/display-shell.js`, ES5).
  Flowbite JS loads after the display script so it can never block the board.
- Every Alpine page stays Flowbite CSS only.

## Alternatives rejected

- Flowbite JS everywhere: two state managers on one page.
- No shell on the displays: the owner chose the Pro shell for staff controls (657dbc6).

## Consequences

- Adding Alpine to a display page also means removing Flowbite JS from it.
- a4b5c51 measured identical row, cell and ticker geometry at 1920x1080 with the shell present;
  `line-height` is pinned to `normal` because Tailwind's preflight would set 1.5.
