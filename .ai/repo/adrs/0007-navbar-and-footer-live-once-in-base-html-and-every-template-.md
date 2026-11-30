---
schema: adr/v1
id: adr-0007
kind: adr
title: Navbar and footer live once in base.html and every template overrides named blocks
status: proposed
date: 2026-11-30
tags:
  - ui
  - templates
related:
  - rule:project.shared-navbar-footer
  - file:templates/base.html
  - file:tests/template-consistency.sh
provenance:
  origin: extracted
  derived_from:
    - commit:cb7982c3e8ee03e0e0267def016ba644f0171ea0
    - commit:2cea9078cce728f3a6209761a8163b2ecc112cd0
    - commit:be71179db608129ac9d34cfeb342356d1f5b4db7
    - commit:dd45aea5f53896d925345ec85f805e4b72086d32
    - commit:69263f5745679cc6371bee7332d0adada83f7317
    - file:templates/base.html
---

# 7. Navbar and footer live once in base.html and every template overrides named blocks

## Context

Sub-pages (glossary, privacy) were added in March 2026 with their own copies of the navigation.
The navbar moved into a `base.html` block (cb7982c), then the footer (2cea907); on 2026-03-22
both were unified across all pages (be71179) and a double footer was fixed with regression tests
(dd45aea). The block table was written into `.claude/CLAUDE.md` (69263f5) and ported to the
project rule `project.shared-navbar-footer` in b853eb3.

## Decision

- `templates/base.html` defines the shared navbar and footer and the blocks `navbar`, `footer`,
  `body`, `body_tag`, `app_script` and `preloads`.
- Templates override blocks according to the table in `.claude/CLAUDE.md`: `index.html` empties
  `navbar` (it renders its own Alpine navbar), `admin.html` empties `navbar`, `footer` and
  `app_script`, the glossary and privacy pages inherit navbar and footer and empty `app_script`.
- No template writes its own `<nav>` or `<footer>` inside `{% block body %}`.
- The display pages (`kiosk.html`, `vyveska.html`) do not extend `base.html` at all (adr-0008).

## Alternatives rejected

- Per-page copies of the navigation: the state before cb7982c, which drifted.

## Consequences

- A nav item is added twice: once in `base.html` (static links) and once in `navItems` in
  `app.js` (the home page's dynamic navbar).
- `tests/template-consistency.sh` and the Playwright specs are what catch a template that breaks
  the table.
