---
schema: feature/v1
id: food-and-drink-menu
kind: feature
title: Browse the food and drinks menu by category
short_title: Food and drinks
headline: Guests see today's food and drinks with prices and allergens, maintained in the same spreadsheet as the beer.
summary: The Menu section builds its tabs from the categories of the food and drinks sheets, showing only food rows marked current, with quantity, price and allergens.
status: stable
weight: 20
adrs:
  - adr-0002
docs:
  - README.md
related:
  - live-tap-list
tags:
  - menu
  - google-sheets
---

## What it does

- Loads the food sheet (`loadFoodData()`) and the drinks sheet (`loadDrinksData()`) and turns
  their categories into tabs in `templates/index.html` (`#jidlo`).
- Shows only food rows marked `x` as current, with quantity, price and allergens.

## What it does not do

- It is not edited in the admin panel; the Firestore `food` collection is no longer used.
- It does not appear on the TV boards.
