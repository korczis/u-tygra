---
schema: knowledge/v1
id: kiosk-operations
kind: knowledge
class: fact
title: "Three display surfaces show the tap list: /kiosk/ and /vyveska/ are ES5 boards for pub TVs, ?kiosk=1 is the Alpine mode for modern browsers"
description: "When setting up or debugging a TV in the pub, or changing anything a display renders."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - kiosk
  - operations
provenance:
  origin: authored
  derived_from:
    - file:templates/kiosk.html
    - file:templates/vyveska.html
    - file:static/js/display-shell.js
    - file:static/js/app.js
    - file:static/js/promos.js
    - commit:7e1afccd69222f1887358abd43200f21a7b0316f
    - commit:655147159e31d4eda511666fb5559267cc42d5b3
    - commit:756818cba32786e0063cb88cbe6f472709f62a22
    - commit:276ed58dfac13b42e1d0e65b86c494c38f9838b2
    - commit:a4b5c51a24aa2985c2d566e6256590e9cb998955
relations:
  - type: documents
    target: adr:adr-0008
  - type: relates_to
    target: adr:adr-0011
---

# Three display surfaces show the tap list

| | `/kiosk/` | `/vyveska/` | `/?kiosk=1` |
|---|---|---|---|
| template | `templates/kiosk.html`, standalone | `templates/vyveska.html`, standalone | `templates/index.html` + `app.js` |
| runtime | ES5, `XMLHttpRequest`, no Alpine | ES5, `XMLHttpRequest`, no Alpine | Alpine, ES2017+ |
| beer refresh | 10 s (`REFRESH_MS`), 8 s request timeout | 90 s (`REFRESH_MS`) | 10 s |
| extras | glossary overlay, ticker (wisdom, promos, Firebase events every 10 s) | row numbers, adaptive fonts | grid/list toggle, clock, staleness, Wake Lock, full reload every 6 h |
| target | TVs with old browsers (Chromecast, LG webOS, Samsung Tizen) | the plainest board | a modern browser on a display |

Both standalone pages are `noindex` (`content/kiosk.md`, `content/vyveska.md`), hide the cursor
and drift by a few pixels against burn-in.

## Controls on `/kiosk/`

- URL: `?dynamic=false` turns the glossary overlay off; `?interval=<min>` (default 5) and
  `?duration=<s>` (default 7) set how often and how long a term shows; `?shell=1` opens the staff
  shell.
- Keys: `M` toggles the staff shell (navbar and drawer, closes after 60 s idle or `Escape`);
  `ArrowRight` / `ArrowLeft` step through glossary terms, `Escape` hides the overlay.
- Clicking the `#` column header shows a term; clicking the ticker label shows a promo.
- Console: `kiosk.help()` (`showTerm`, `listTerms`, `setInterval`, `setDuration`) and
  `ticker.help()` (`showWisdom`, `showEvent`, `showPromo`, `scrollText`).
- The ticker is a state machine (idle, fadeout, scrolling, pause, fadein; 756818c); promos come
  from `static/js/promos.js` and run at most every 15 minutes.

The shell (`templates/partials/display-shell.html`, `static/js/display-shell.js`) is in the
markup of both standalone pages and hidden by an unlayered rule until `body.shell-open`, so a TV
browser that drops Tailwind's cascade layers still shows only the board.

## Constraints that bite

- No `let`, `const`, arrow functions, template literals, `async`, optional chaining or dynamic
  `import()` in these templates: one syntax error blanks the board (6551471).
- Firebase on `/kiosk/` uses `firebase-app-compat.js` and `firebase-firestore-compat.js` loaded
  by script tag, never the modular SDK.
- A failed refresh keeps the last rendered rows; `/kiosk/` then shows a staleness indicator.
- The README and `.claude/CLAUDE.md` give older refresh intervals (90 s or 2 min for the kiosk);
  the values above are the code's, set in 276ed58.
