---
schema: knowledge/v1
id: firebase-data-model
kind: knowledge
class: fact
title: "Firestore holds events, photos and one settings document; any signed-in Google account may write them"
description: "Before changing the admin panel, the events or gallery rendering, or the Firebase rules."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - firebase
  - data
  - security
provenance:
  origin: authored
  derived_from:
    - file:firestore.rules
    - file:storage.rules
    - file:firebase.json
    - file:.firebaserc
    - file:static/js/admin.js
    - file:static/js/app.js
    - file:templates/aktuality.html
    - commit:fe520702e0687de44f7249111e3369b208c18d80
    - commit:e3f076bb31fcd0aeb5e8f092660f36d50098ba10
    - commit:8aeb58e00bf6f45806c3c557b947fd491d3d6f96
relations:
  - type: documents
    target: adr:adr-0004
---

# Firestore holds events, photos and one settings document

Project `u-tygra` (`.firebaserc`). `firebase.json` deploys `firestore.rules`,
`firestore.indexes.json` (empty) and `storage.rules`; no pipeline runs that deploy.

## Collections

| collection | document id | fields written by `admin.js` | read by |
|---|---|---|---|
| `events` | `Date.now()` string | `title`, `date`, `time`, `category`, `description`, `image` | home page (`loadFirebaseData()`), `/aktuality/`, `/kiosk/` ticker (compat SDK) |
| `photos` | `Date.now()_<i>` | `alt`, `category` (`interior`, `beer`, `food`, `events`, `salonek`), `createdAt`, `url` (a data URL) | admin only in practice |
| `settings` | `announcement` | `text` | admin only (the rules make it auth-only) |
| `food` | none written | none (the food CRUD was removed in 1743322 and 8aeb58e) | nobody |

Event categories in the admin: `hudba`, `sport`, `zapas`, `degustace`, `kviz`, `akce`,
`turnaj`, `tema`, `jine`. The home page shows events from seven days back onward, at most six;
`/aktuality/` routes an event by a slug of title and date (`#<slug>`).

## Rules

- `events`, `photos`, `food`: `allow read: if true; allow write: if request.auth != null`.
- `settings/{doc}`: read and write only when authenticated.
- Storage: only `photos/{fileName}`, public read, authenticated write under 10 MB of `image/*`.

## Behaviour worth knowing

- Writing requires only a signed-in user, not a particular one: the admin panel's Google
  sign-in is the whole access control.
- Photos are stored as data URLs inside the Firestore document (`_fileToDataUrl`), so image size
  is bounded by Firestore's document size limit, not by `storage.rules`.
- Event images try Firebase Storage under `events/<id>/<name>` first; `storage.rules` do not
  allow that path, and Storage was taken out of use in e3f076b.
- `loadFirebaseData()` loads `photos` into `firebasePhotos`, but the gallery renders the static
  `galleryItems` list in `templates/index.html`; uploaded photos do not appear on the site.
- The admin falls back to localStorage (`STORAGE_PREFIX` keys) when `window.FIREBASE_CONFIG` is
  missing or Firebase fails; such data never leaves the browser.
- `window.FIREBASE_CONFIG` is inlined in `templates/index.html`, `admin.html` and
  `aktuality.html`; a config change touches all three.
