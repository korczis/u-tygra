---
schema: feature/v1
id: staff-admin-panel
kind: feature
title: Let staff manage events and photos without a deploy
short_title: Staff admin
headline: Staff sign in with Google on a hidden page and edit events and photos that the site and the TVs pick up.
summary: /admin/ (linked from nowhere) signs in with Google through Firebase Authentication and offers hash-routed tabs for photos, events and settings, writing to Firestore with a localStorage fallback.
status: stable
weight: 60
adrs:
  - adr-0004
docs:
  - README.md
related:
  - events-and-news
tags:
  - admin
  - firebase
---

## What it does

- `/admin/` (`templates/admin.html`, `static/js/admin.js`), reachable only by URL, signs staff
  in with Google through Firebase Authentication.
- Creates, edits and deletes events and uploads photos into Firestore; keeps a localStorage copy
  and works on localStorage alone when Firebase is not configured.
- Tabs are hash-routed (`#photos`, `#events`, `#settings`).

## What it does not do

- It does not edit the beer, food or drinks menus; those are the Google spreadsheet.
- It does not restrict who may write: any signed-in Google account passes `firestore.rules`.
- Uploaded photos do not reach the public gallery, and the announcement saved under
  `settings/announcement` is readable only by signed-in users, so the public pages do not show it
  (curated note `firebase-data-model`).
