---
schema: feature/v1
id: tv-tap-board
kind: feature
title: Show the tap list full-screen on the pub's TVs
short_title: TV tap board
headline: Any TV with a browser in the pub becomes a live beer board that keeps running unattended, even on old Smart TVs.
summary: /kiosk/ and /vyveska/ are ES5 full-screen boards refreshing from the beer sheet, with a glossary overlay, an events and promo ticker and a hidden staff shell on /kiosk/; ?kiosk=1 is the same board for modern browsers.
status: stable
weight: 40
featured: true
adrs:
  - adr-0008
  - adr-0011
  - adr-0002
docs:
  - README.md
related:
  - live-tap-list
  - beer-glossary
  - events-and-news
tags:
  - kiosk
  - display
---

## What it does

- `/kiosk/` (`templates/kiosk.html`) and `/vyveska/` (`templates/vyveska.html`) render the beer
  sheet full-screen in ES5, refreshing every 10 s and 90 s, keeping the last rows when a refresh
  fails.
- `/kiosk/` adds a glossary overlay, a ticker of wisdom, promotions and Firebase events, and a
  hidden Flowbite Pro staff shell (`M` or `?shell=1`).
- `/?kiosk=1` turns the Alpine home page into a board for modern browsers.

## What it does not do

- No remote control or central configuration: each screen is tuned by URL parameters
  (curated note `kiosk-operations`).
- No food or drinks menu on the boards.
