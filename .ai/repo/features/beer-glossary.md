---
schema: feature/v1
id: beer-glossary
kind: feature
title: Look up any beer term in a Czech glossary
short_title: Beer glossary
headline: Guests can learn what a style, hop or brewing term means, each on its own page with related terms and a fun fact.
summary: /glosar/ lists the terms with a category filter and /glosar/<term>/ explains one term with its English name, cross-links and a fun fact; the same terms feed the kiosk overlay through /glosar-data/.
status: stable
weight: 50
adrs:
  - adr-0013
  - adr-0012
docs:
  - README.md
related:
  - tv-tap-board
tags:
  - glossary
  - content
---

## What it does

- Lists every term in `content/glosar/` on `/glosar/` with a category filter
  (`templates/glosar/list.html`).
- Gives each term a page at `/glosar/<term>/` with its English name, related terms and a fun
  fact (`templates/glosar/page.html`).
- Publishes the terms as JSON at `/glosar-data/` for the kiosk overlay
  (`templates/glosar-json.html`).

## What it does not do

- No search box; filtering is by category only.
- It is Czech only; the English name is a field of a term, not a translation of the page.
