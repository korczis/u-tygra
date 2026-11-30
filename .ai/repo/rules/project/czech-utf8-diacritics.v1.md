---
id: project.czech-utf8-diacritics
version: 1
kind: rule
title: User-facing text is Czech with full diacritics, written as UTF-8
description: All user-facing text is Czech with correct diacritics, stored as direct UTF-8 characters; \uXXXX escapes in static/js are refused by the pre-commit hook.
statement: Write every user-facing text in Czech with correct diacritics as direct UTF-8 characters, never as \uXXXX escapes in JavaScript.
status: active
class: blocking
depends_on: []
tags: [content, i18n, czech]
---

# Rationale

The pub's guests read Czech; "Svetly lezak" instead of "Světlý ležák" reads as broken. Direct
UTF-8 keeps the source readable and searchable; escapes hide typos.

# Required behaviour

- Menus, navigation, beer styles, glossary, trivia and UI labels use full diacritics
  (Domů, Na čepu, Jídlo, Salónek, Kontakt; Světlý ležák, Pšeničné, Žatecký chmel).
- Files are UTF-8. In `static/js/*.js` characters are written directly (ě, š, č, ř, ž, ý, á,
  í, é, ú, ů, ť, ď, ň), never as `\uXXXX`.
- Proper nouns (breweries, places) keep their own spelling.

# Failure behaviour

`.githooks/pre-commit` refuses a non-UTF-8 staged file and a `\uXXXX` escape in staged
`static/js/*.js`, and warns on known words missing diacritics in templates.

# Verification

```sh
grep -n '\\u[0-9a-fA-F]\{4\}' static/js/*.js && exit 1 || true
```
