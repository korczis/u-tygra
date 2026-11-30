---
schema: adr/v1
id: adr-0004
kind: adr
title: Firebase holds staff-editable events and photos behind a hidden Google-authenticated admin panel
status: proposed
date: 2026-11-30
tags:
  - data
  - firebase
  - admin
related:
  - file:firestore.rules
  - file:storage.rules
  - file:static/js/admin.js
  - file:templates/admin.html
  - test:tests/admin.spec.ts
provenance:
  origin: extracted
  derived_from:
    - commit:b3d2be24f8954d063c268ca5580c4c2cf34cbb5d
    - commit:b0fe431ecec832b67f1d463d0a03e880a153ff6d
    - commit:fe520702e0687de44f7249111e3369b208c18d80
    - commit:7bca2d5f7c04e0ce4fdc79c88e6105e97c29f50f
    - commit:e3f076bb31fcd0aeb5e8f092660f36d50098ba10
    - commit:0be3d29ff6a290c4996b00ed65654434c3c9bb84
    - commit:17433223f440b8d407416ef04f2bc57a727ef26b
    - file:firestore.rules
---

# 4. Firebase holds staff-editable events and photos behind a hidden Google-authenticated admin panel

## Context

Events (live music, tastings, quizzes) and photos need editing by staff without a deploy. On
2026-03-21 a hidden `/admin/` route was added "accessible by URL only" with a localStorage
backend and Firebase hooks (b3d2be2), the Firebase project `u-tygra` was configured (b0fe431,
`.firebaserc`), and the admin was switched to Firestore with localStorage as fallback (fe52070).
Firebase Storage was then removed from the upload path because the bucket was not set up and
produced CORS errors (e3f076b); photos are stored as data URLs or served from the site.
On 2026-03-22 the public pages started reading events and photos (0be3d29), and food left
Firebase for the spreadsheet (1743322, adr-0002).

## Decision

- Firestore collections `events`, `photos` (and `food`, still declared) are public-read and
  writable only by staff: a signed-in user with a document `admins/{uid}`, which no client can
  write (Firebase console or Admin SDK only). `settings/announcement` is public-read; the rest
  of `settings` is staff-only. Storage `photos/` and `events/{eventId}/` take staff image uploads
  under 10 MB (`firestore.rules`, `storage.rules`, `tests/firebase/rules.test.mjs`). Until
  0ef7d5f any signed-in Google account could write, and the announcement was invisible to the
  public pages.
- Staff sign in with Google through Firebase Authentication (`signInWithPopup`) on `/admin/`,
  which no navigation links to (`content/admin.md`, `extra.hidden = true`).
- The public pages read with the modular SDK (`loadFirebaseData()` in `app.js`, and
  `templates/aktuality.html`); the ES5 kiosk reads events with the compat SDK (adr-0008).
- The web config is inlined as `window.FIREBASE_CONFIG` in `index.html`, `admin.html` and
  `aktuality.html`; it is a public client identifier, not a secret.
- When Firebase is not configured the admin works against localStorage only.

## Alternatives rejected

- localStorage only (b3d2be2): data would never leave the editor's browser.
- Firebase Storage for uploads: removed in e3f076b while the bucket was not initialised.

## Consequences

- Authorisation is "signed in", not "is staff": any Google account that signs in to the
  project's auth can write `events` and `photos`. Restricting writers needs a rule change
  deployed with `firebase deploy --only firestore:rules`, which no CI job runs.
- `storage.rules` allow writes only under `photos/{fileName}`, while `uploadEventImage()` in
  `admin.js` writes under `events/<id>/`; those uploads are refused if Storage is ever enabled.
- `firebasePhotos` is loaded on the home page but the gallery renders the static list in
  `templates/index.html`.
- `dataconnect/` (a48f34e) is a Firebase Data Connect scaffold that `firebase.json` does not
  reference and no code uses.
