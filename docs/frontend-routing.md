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

## Month-Based Navigation

Transactions and Budgets store their selected month in the URL query string as
`month=YYYY-MM`. The Dashboard always uses the current local calendar month and
does not use this URL state.

Rules:

- If `month` is missing or invalid on Transactions and Budgets, those pages use
  the current month.
- Dashboard ignores a `month` parameter and removes only that parameter from
  its URL with replacement history. Other query parameters are preserved.
- The Dashboard refreshes its current month at local month rollover and when
  the window regains focus or visibility.
- The month is not stored in localStorage.
- Transactions and Budgets use the URL-selected month; the Dashboard uses the
  current month independently.
- Navigation links preserve the selected month for Transactions and Budgets.

Examples:

- `/dashboard`
- `/transactions?month=2026-06`
- `/budgets?month=2026-06`

## Period Navigator

The shared PeriodNavigator appears in the app layout on Transactions and
Budgets, using their URL-selected month. It is not rendered on the Dashboard,
which is current-month-only.

It uses the selected month from the URL and moves one month backward or forward
at a time. Navigation updates the query string with `replace: true` so month
changes do not create extra history entries.
The current Transactions and Budgets integrations use monthly navigation; the
shared period model and utilities do not yet drive page queries.

## Bottom Navigation

The mobile bottom navigation links to the main app destinations and preserves the current month in each link.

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
It also preserves the month in its links and highlights the active route.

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
