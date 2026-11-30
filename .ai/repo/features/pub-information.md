---
schema: feature/v1
id: pub-information
kind: feature
title: Find the pub, its hours, the private room and how to book
short_title: Visit the pub
headline: Everything a guest needs to come by is on one page in Czech, with every section linkable and shareable.
summary: The home page's sections (about, private room, reservations by phone, gallery with lightbox, map and contact) render from zola.toml business data, with hash links that update the page title and social preview per section.
status: stable
weight: 80
adrs:
  - adr-0001
  - adr-0006
  - adr-0007
  - adr-0012
rules:
  - project.shared-navbar-footer
  - project.mobile-first-responsive
  - project.czech-utf8-diacritics
docs:
  - README.md
tags:
  - content
  - seo
---

## What it does

- Renders the about, private room (`#salonek`), reservations (`#rezervace`), gallery
  (`#galerie`, with a keyboard lightbox) and contact (`#kontakt`, with a map embed) sections of
  `templates/index.html` from `zola.toml` `[extra]`.
- Keeps every section linkable: the hash updates as the visitor scrolls and the page title and
  social meta tags follow (`updateSectionMeta()`).

## What it does not do

- No online booking: reservations are phone links (`tel:` to `extra.phone_bar` and
  `extra.phone_ops`).
- The gallery is the static image list in the template, not the photos uploaded in the admin.
