---
id: project.mobile-first-responsive
version: 1
kind: rule
title: Every UI is mobile-first and responsive from 320px to 4K
description: Tailwind classes are written mobile-first, layouts hold from 320px to 1920px (kiosk to 3840px), touch targets are at least 44x44px and nothing scrolls horizontally.
statement: Write every layout mobile-first (base classes for mobile, then sm/md/lg/xl), with no horizontal scroll at any width, touch targets of at least 44x44px and responsive images.
status: active
class: blocking
depends_on: []
tags: [ui, responsive, tailwind]
---

# Rationale

Most guests open the site on a phone at the bar; the kiosk runs on a 32" TV. One layout has to
serve both ends without a separate mobile site.

# Required behaviour

- Base classes target mobile; wider screens are added with `sm:`, `md:`, `lg:`, `xl:`.
- Layouts are checked at 320, 768, 1024, 1440 and 1920px; kiosk mode also at 3840px.
- Touch targets are at least 44x44px on mobile; no viewport scrolls horizontally.
- Images use responsive sizing (`w-full`, `object-cover`, `aspect-*`).
- Navigation is an accordion on mobile (`md:hidden`) and a horizontal bar on desktop
  (`hidden md:flex`); grids go from one column up (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).

# Failure behaviour

A layout that overflows or shrinks a control below 44px on any listed width is a defect and does
not merge.

# Verification

```sh
zola build && npx playwright test
```
