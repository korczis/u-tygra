---
schema: adr/v1
id: adr-0012
kind: adr
title: Czech is the only site language and every string is raw UTF-8 with full diacritics
status: proposed
date: 2026-11-30
tags:
  - content
  - i18n
related:
  - rule:project.czech-utf8-diacritics
  - file:.githooks/pre-commit
  - file:.aiad/doctrine/czech-first.doctrine.md
  - file:zola.toml
provenance:
  origin: extracted
  derived_from:
    - commit:05b370150bb14d840c4390adc5f86931924d8ea2
    - commit:e4093f4ef16d991799f48d81f88cd9bc3318fd48
    - commit:e66783d467b9a506061bef09c9d0dfaaa2edea0d
    - commit:c6f99af4f3e5c760d62d416e9dc1e67fd991a79c
    - commit:f5e53fb27d6f10e651c61912c440bc2e784ceb35
    - commit:7bd2fe4f2e5ee95bac39df246cea01f6e3cbe7c1
    - file:.githooks/pre-commit
---

# 12. Czech is the only site language and every string is raw UTF-8 with full diacritics

## Context

The pub's guests read Czech. Missing diacritics recurred through the history: the kiosk was
localised on day one (05b3701), the Inter font was loaded with `latin-ext` for Czech glyphs
(e4093f4), and several sweeps restored diacritics in templates and data (e66783d, c6f99af,
3b94dd9, 120f187, 7bd2fe4). On 2026-03-21 f5e53fb replaced 163 `\uXXXX` escapes in `app.js`
with literal characters, because escaped text rendered wrongly in the kiosk and was unreadable in
review, and made the pre-commit hook refuse them.

## Decision

- The site is Czech only: `default_language = "cs"` in `zola.toml`, `lang="cs"`, no translation
  layer. Glossary pages may carry an English term in `extra.en`.
- Every user-facing string carries full Czech diacritics.
- Source files are UTF-8 and Czech characters are written literally, never as `\uXXXX` escapes.
- The pre-commit hook refuses non-UTF-8 staged `.md` and `.html` files and `\uXXXX` in staged
  `static/js/*.js`, and warns on a short list of known undiacriticised words in templates.

## Alternatives rejected

- Unicode escapes in JavaScript: the state before f5e53fb.

## Consequences

- The escape check covers `static/js/` only: the inline scripts of `templates/kiosk.html` still
  contain `\u` escapes (for example the load-failure message), which the hook does not see.
- The diacritics check is a word list, not a spell checker; review remains the real gate.
