---
schema: adr/v1
id: adr-0013
kind: adr
title: The beer glossary is a Zola section with one routable page per term, also served as JSON to the kiosk
status: proposed
date: 2026-11-30
tags:
  - content
  - glossary
related:
  - file:content/glosar/_index.md
  - file:templates/glosar/list.html
  - file:templates/glosar/page.html
  - file:templates/glosar-json.html
  - file:content/glosar-data.md
provenance:
  origin: extracted
  derived_from:
    - commit:30e48f5f4831b653f1a055c0b1c92598a8134a5f
    - commit:a59d198319cba9db602aa75d9c60578086052f5b
    - commit:145347d7294989a1b10483e5f9d0ce7ffe007fba
    - commit:097b030967fb9492eb1edfe5b3d65db466c183e1
    - commit:f857b0d5796f8e644435c0aedb33170f247a607e
    - commit:13ebf196bdb301063f0506d20339199e3c92a166
    - file:templates/glosar-json.html
---

# 13. The beer glossary is a Zola section with one routable page per term, also served as JSON to the kiosk

## Context

Beer terms first lived in the `glossary` array of `app.js`, rendered on the home page. On
2026-03-21 they became a Zola section with one page per term (30e48f5, 37 terms) so that each has
its own URL, title, description and Open Graph tags; the list page lost its dependency on `app()`
(a59d198). The section grew to 62, 71, 249 and 401 terms the same day (48eb25e, a48f34e,
84e3bd4, f857b0d), gained inline cross-links (145347d) and a `funfact` per term (097b030), and
the kiosk started showing terms in an overlay and ticker.

## Decision

- `content/glosar/` holds one Markdown page per term with TOML front matter: `title`,
  `description`, and `extra.en`, `extra.category`, `extra.related`, `extra.funfact`.
- `/glosar/` (`templates/glosar/list.html`) lists terms with an Alpine category filter that does
  not use `app()`; `/glosar/<term>/` (`templates/glosar/page.html`) renders a term with
  breadcrumbs and related terms.
- `/glosar-data/` (`content/glosar-data.md`, hidden, rendered by `templates/glosar-json.html`)
  emits the section as a JSON array of `title`, `desc`, `en`, `funfact` for the kiosk.

## Alternatives rejected

- The glossary as data inside `app.js`: unroutable and invisible to search engines.

## Consequences

- `templates/glosar-json.html` writes the values into the JSON without JSON escaping: a
  backslash or a line break in a term's title, description or fun fact produces invalid JSON,
  and the kiosk's `JSON.parse` then leaves the overlay and the ticker without terms.
- The glossary pages skip `app.js` (1b0225d), so nothing from the home component is available
  there.
