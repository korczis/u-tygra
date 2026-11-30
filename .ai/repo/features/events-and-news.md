---
schema: feature/v1
id: events-and-news
kind: feature
title: Follow upcoming events and open each one by its own link
short_title: Events
headline: Live music, tastings, quizzes and matches appear on the site as soon as staff add them, each with a shareable page.
summary: Events stored in Firestore show on the home page (from a week back onward) and on /aktuality/, where each event has a hash-routed detail view with its own title, description and social preview.
status: stable
weight: 30
featured: true
adrs:
  - adr-0004
docs:
  - README.md
related:
  - staff-admin-panel
  - tv-tap-board
tags:
  - firebase
  - events
---

## What it does

- Reads the Firestore `events` collection on the home page (`loadFirebaseData()` in
  `static/js/app.js`): events from seven days back onward, at most six.
- Lists every event on `/aktuality/` (`templates/aktuality.html`) with a detail view per event at
  `#<slug>` (title and date), updating the page title and social meta tags.
- Feeds the `/kiosk/` ticker through the Firebase compat SDK.

## What it does not do

- Nothing is published by a deploy: events exist only in Firestore, written from `/admin/`.
- No calendar export, booking or ticketing.
