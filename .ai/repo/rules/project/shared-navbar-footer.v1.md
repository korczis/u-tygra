---
id: project.shared-navbar-footer
version: 1
kind: rule
title: Navbar and footer live once in base.html; templates override blocks by the table
description: Navbar and footer are defined only in templates/base.html; every template extending it overrides navbar, footer, body_tag and app_script exactly as the block table says.
statement: Define the navbar and footer only in templates/base.html, never inline in a page body, and override the navbar, footer, body_tag and app_script blocks exactly as the block table in this rule requires.
status: active
class: blocking
depends_on: []
tags: [ui, templates, zola]
---

# Rationale

Duplicated navigation drifts: one page gains a link the others never get. One definition, and a
fixed table of who overrides what, keeps every page consistent.

# Required behaviour

| Block        | index.html               | admin.html          | glosar/*.html        | privacy.html       | Default          |
|--------------|--------------------------|---------------------|----------------------|--------------------|------------------|
| `navbar`     | empty (own nav in body)  | empty (own header)  | inherit              | inherit            | shared nav       |
| `footer`     | inherit                  | empty               | inherit              | inherit            | shared footer    |
| `body_tag`   | inherit (app() + x-cloak)| custom (no x-data)  | custom (filter only) | custom (no x-data) | app() + x-cloak  |
| `app_script` | inherit (app.js)         | empty (admin.js)    | empty                | empty              | app.js           |
| `analytics`  | inherit (GA4)            | empty (staff-only)  | inherit              | inherit            | GA4 + consent    |

- `kiosk.html` overrides both `navbar` and `footer` to empty.
- Never put a `<nav>` or `<footer>` inside `{% block body %}`.
- URLs use `{{ config.base_url | safe }}`.
- A page that does not need `app.js` overrides `{% block app_script %}{% endblock %}`.
- Subpages put breadcrumbs inside `<main class="pt-24">`.
- Adding or removing a nav item changes both `base.html` (static links) and `navItems` in
  `static/js/app.js` (dynamic navigation) in the same change.

# Failure behaviour

`tests/template-consistency.sh` fails on a built page that breaks the structure.

# Verification

```sh
zola build && bash tests/template-consistency.sh
```
