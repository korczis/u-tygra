---
schema: adr/v1
id: adr-0010
kind: adr
title: Styling is Tailwind v4 with the Flowbite plugin on Flowbite Pro blocks, built ahead of time and committed
status: proposed
date: 2026-11-30
tags:
  - ui
  - flowbite
  - build
related:
  - rule:project.mobile-first-responsive
  - file:styles/tailwind.css
  - file:static/css/tailwind.css
  - file:package.json
  - file:templates/base.html
provenance:
  origin: extracted
  derived_from:
    - commit:59b39cbc763305892a473b2164b789c1a544c63e
    - commit:54f6b97ade291b5a26407380e5cb2f2731f65d40
    - commit:dc15234b4fb47807976f8de8e3f0d3f3a334a1c5
    - file:styles/tailwind.css
    - file:package.json
---

# 10. Styling is Tailwind v4 with the Flowbite plugin on Flowbite Pro blocks, built ahead of time and committed

## Context

Until October 2026 every page loaded the Tailwind Play CDN (`cdn.tailwindcss.com`, configured
inline in `base.html`) and Flowbite's CSS from jsDelivr. On 2026-10-29, on branch
`feature/flowbite-pro-ui`, 59b39cb ("build the interface on Flowbite Pro") moved the site to
Tailwind v4 with the Flowbite plugin, built ahead of time, and rebuilt the shell from Pro
marketing blocks; 54f6b97 removed the stale CDN
references from the README and from `.aiad/commands/test-links`. The branch has not been merged
to `main` at the time of writing, so the deployed site still uses the Play CDN.

## Decision

- `styles/tailwind.css` is the only Tailwind entry: `@import "tailwindcss"`,
  `@plugin "flowbite/plugin"`, `@source` over Flowbite, `templates/`, `content/` and `static/js/`,
  the `tiger` and `brew` palettes as `@theme` tokens with `primary` mapped to `tiger`, and the
  Tailwind v3 base defaults the markup still relies on.
- `npm run build:css` (or `make css`) writes the minified `static/css/tailwind.css`, which is
  committed, so `zola build` and both Pages pipelines need no Node.
- The navbar, footer, breadcrumbs (`templates/partials/breadcrumb-*.html`), 404 and offline pages
  are adapted from Flowbite Pro blocks. No Pro source file is committed; the repository is
  public.
- The CSP no longer allows `cdn.tailwindcss.com`.

## Alternatives rejected

- Keeping the Play CDN: a runtime compiler in production, not the owner's Pro kit, and a CSP
  exception for a third-party script.
- Building CSS in CI: not chosen; committing the output keeps both Pages pipelines Zola-only.

## Consequences

- Every change to a template, `content/` or a class string in `static/js/` that introduces a new
  utility needs `npm run build:css` and a commit of `static/css/tailwind.css` (dc15234 is such a
  rebuild); otherwise the class is missing in production.
- Class names assembled at run time are invisible to the scanner; the brewery icon colours are
  safelisted with `@source inline(...)`.
- Tailwind v3 utilities whose meaning changed in v4 (`rounded`, `outline-none`, `flex-shrink-0`,
  `backdrop-blur-sm`) were renamed in 59b39cb; v3 habits reintroduce them.
