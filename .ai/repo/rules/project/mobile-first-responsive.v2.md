---
id: project.mobile-first-responsive
version: 2
kind: rule
title: Every UI is mobile-first and responsive from 320px to 4K
description: Tailwind classes are written mobile-first, layouts hold from 320px to 1920px (kiosk to 3840px), touch targets are at least 44x44px and nothing scrolls horizontally.
statement: Write every layout mobile-first (base classes for mobile, then sm/md/lg/xl), with no horizontal scroll at any width, a header that stays one row, touch targets of at least 44x44px, WCAG 2.2 AA contrast and no axe A/AA violation, and responsive images; tests/responsive.spec.ts enforces it.
status: active
class: blocking
depends_on: []
tags: [ui, responsive, tailwind]
---

# Rationale

Version 2 adds WCAG AA contrast and the one-row header to the statement and makes the rule
enforced: `tests/responsive.spec.ts` (7 pages x 5 widths, axe at 320 and 1440px) gates both
deployments. Its first run found horizontal scroll on every page at 320px, 40px hamburgers,
footer links of 17-32px, contrast down to 1.79:1 and a navbar wrapping at 768-990px.

Most guests open the site on a phone at the bar; the kiosk runs on a 32" TV. One layout has to
serve both ends without a separate mobile site.

# Required behaviour

- Base classes target mobile; wider screens are added with `sm:`, `md:`, `lg:`, `xl:`.
- Layouts are checked at 320, 768, 1024, 1440 and 1920px; kiosk mode also at 3840px.
- Touch targets are at least 44x44px on mobile; no viewport scrolls horizontally.
- Images use responsive sizing (`w-full`, `object-cover`, `aspect-*`).
- Navigation is an accordion below `lg` (`lg:hidden`) and a horizontal bar from `lg`
  (`hidden lg:flex`): nine links do not fit one row at 768-990px. The header stays one row at
  every width. Grids go from one column up (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).
- Text meets WCAG AA contrast (muted text on the dark background is `brew-400` or lighter;
  white text sits on `tiger-700`/`primary-700` or darker).

# Failure behaviour

`tests/responsive.spec.ts` fails on any page and width that scrolls horizontally, wraps the
header, has a touch target under 44x44px at 320px (links inside running text excepted, WCAG
2.5.8), or has an axe WCAG 2.2 A/AA violation at 320 and 1440px; CI blocks both deployments.

# Verification

```sh
npx playwright test tests/responsive.spec.ts
```
