# Frontend Routing and Navigation

## Overview

The app uses React Router with a protected application area and a separate auth area.

The protected shell is rendered by the app layout, while auth screens use a dedicated auth layout.

## Main App Routes

The current route map includes:

- `/dashboard`
- `/transactions`
- `/budgets`
- `/accounts`
- `/tools`
- `/categories`
- `/login`
- `/signup`
- `/forgot-password`
- `/reset-password`

The root route redirects to `/login`.
The protected app index route redirects to `/dashboard`.
The `/tools/categories` path redirects to `/categories`.

## Period and Filter Navigation

Budgets stores its selected month in the URL as `month=YYYY-MM`. Transactions
keeps that convention for monthly periods and stores other selected periods and
filters in its own URL state. The Dashboard always uses the current local
calendar month and does not use this URL state.

Rules:

- If `month` is missing or invalid on Budgets and monthly Transactions, those
  pages use the current month.
- Transaction periods use these parameters:
    - Monthly: `month=YYYY-MM` (the legacy-compatible default).
    - Weekly: `period=weekly&week=YYYY-MM-DD`, where `week` is the Monday date.
    - Yearly: `period=yearly&year=YYYY`.
    - Custom: `period=custom&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`.
- Transaction filters use `search`, `type`, `accountId`, and `categoryId`.
  Invalid period values fall back to a valid `month` when supplied, otherwise
  to the current local month. Invalid transaction types and overlong searches
  are ignored.
- The Period & Filters dialog edits drafts; Apply commits the period and filters
  together, resets pagination, and writes one URL history entry. Cancel and
  Escape discard drafts. Previous/next period actions also update URL state.
- Transaction API requests map monthly periods to `month`; weekly, yearly, and
  custom periods map to inclusive `startDate` and `endDate`. The URL's `week`
  and `year` fields are UI state, not API query parameters.
- Transactions period/filter parameters are not carried to Dashboard or
  Budgets navigation.
- Dashboard ignores a `month` parameter and removes only that parameter from
  its URL with replacement history. Other query parameters are preserved.
- The Dashboard refreshes its current month at local month rollover and when
  the window regains focus or visibility.
- The selected month is not stored in localStorage.
- Budgets and monthly Transactions use URL-selected months; the Dashboard uses
  the current month independently.
- App navigation preserves monthly selection where applicable and does not
  carry transaction-only period or filter parameters to Dashboard or Budgets.

Examples:

- `/dashboard`
- `/transactions?month=2026-06`
- `/budgets?month=2026-06`

## Period Navigator

The shared controlled PeriodNavigator is rendered by the Transactions page and
by the app layout on Budgets. Transactions displays its selected-period label
and matching transaction count, opens the Period & Filters dialog from the
label, and navigates according to the active period. Custom periods disable
arrows. Budgets remains monthly. Dashboard is current-month-only and has no
PeriodNavigator.

The component is presentation-only; pages provide labels, counts, URL-backed
state, and callbacks.

## Bottom Navigation

The mobile bottom navigation links to the main app destinations and preserves
the monthly selection when one applies.

Current mobile global destinations:

- Overview
- Budgets
- Accounts
- Tools

Transactions is not a mobile global destination. It remains an independent
`/transactions` route and feature, exposed through the Dashboard section's
secondary navigation alongside `/dashboard`.

The Dashboard global item is active on both `/dashboard` and `/transactions`.
Within the secondary navigation, Overview is active on `/dashboard` and
Transactions is active on `/transactions`. The active route is highlighted
based on the current pathname.
Tools uses prefix matching so nested tool routes remain active when the user drills into them.

Example:

If the current URL is `/budgets?month=2026-05`, tapping Accounts navigates to `/accounts?month=2026-05`.

## Desktop Navigation

The desktop sidebar shows the same main destinations plus Transactions.
It preserves the month in its links when one applies and highlights the active
route.

## Contextual Floating Action

The shared floating `+` button is registered by the active page and rendered by the app layout.

Current behavior:

- Dashboard: add transaction
- Transactions: add transaction
- Budgets: add budget
- Accounts: add account
- Categories: add section or add category, depending on whether any sections exist
- Tools: hidden unless a page registers an action

The action is page-driven so the layout can stay generic.

## Tools Route

The current Tools page contains:

- Categories
- Profile
- Settings

Categories links to `/categories`; Profile and Settings link to `/tools/profile`
and `/tools/settings`. Profile owns the user's application profile fields, while
Settings currently owns the device-local theme preference.

## Route Guidelines

- Use links for navigation.
- Use buttons for actions.
- Preserve month in app navigation where relevant.
- Keep route-level logic in pages or layouts, not low-level components.
- Avoid duplicating navigation config when a shared nav source already exists.

The local Vite server serves the SPA during development. Direct navigation and refreshes of nested routes should be covered by local browser tests.
