# Frontend Routing and Navigation

## Overview

The app uses React Router with a protected application area and a separate auth area.

The protected shell is rendered by the app layout, while auth screens use a dedicated auth layout.

## Main App Routes

The current route map includes:

- `/dashboard`
- `/transactions` (Transactions Overview)
- `/transactions/list` (Transaction History)
- `/budgets`
- `/accounts`
- `/tools/profile`
- `/tools/settings`
- `/categories`
- `/login`
- `/signup`
- `/forgot-password`
- `/reset-password`

The root route redirects to `/login`.
The protected app index route redirects to `/dashboard`.
The protected `/tools` index redirects to `/tools/settings`.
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
- `/transactions?month=2026-06` (Overview)
- `/transactions/list?month=2026-06` (History)
- `/budgets?month=2026-06`

## Transactions Section

Transactions shares one layout and URL-backed period/filter selection across
its two child views:

- **Overview** at `/transactions` is a structural landing page for future
  transaction insights. It reports the matching transaction count without
  loading the full History list.
- **History** at `/transactions/list` owns the existing transaction list,
  pagination, editing, and archive workflows.
- The secondary Overview/History navigation is available on both views.
  Switching views preserves period, filters, and unrelated query parameters,
  while dropping the History-only `page` parameter.
- The shared Transactions layout owns the PeriodNavigator, Period & Filters
  dialog, transaction creation/edit dialog, and primary action. Neither view
  mounts a duplicate dialog or navigator.

## Period Navigator

The shared controlled PeriodNavigator is rendered by the Transactions page and
by the app layout on Budgets. Transactions displays its selected-period label
and matching transaction count, opens the Period & Filters dialog from the
label, and navigates according to the active period. Custom periods disable
arrows. Budgets remains monthly. Dashboard is current-month-only and has no
PeriodNavigator.

The component is presentation-only; pages provide labels, counts, URL-backed
state, and callbacks.

## Mobile Navigation

The mobile bottom navigation links to the main app destinations and preserves
the monthly selection for Budgets. It preserves Transactions period/filter
state when navigating between its Overview and History destinations and drops
History pagination.

Current mobile global destinations:

- Home
- Transactions
- Budgets
- Accounts

Categories, Profile, Settings, and Logout are available from the hamburger menu
in the top bar on mobile and desktop.

The Transactions item is active on both `/transactions` and
`/transactions/list`. The Dashboard Home item is active only on `/dashboard`.
Transactions has its own secondary Overview/History navigation; Dashboard no
longer has a secondary section navigation.
Example:

If the current URL is `/budgets?month=2026-05`, tapping Accounts navigates to `/accounts?month=2026-05`.

## Desktop Navigation

The desktop sidebar links to Dashboard, Transactions, Budgets, and Accounts.
The hamburger menu in the top bar provides Categories, Profile, Settings, and
Logout. The sidebar preserves the month for Budgets and transaction
period/filter state when already inside Transactions, while dropping History
pagination. The Transactions item is active for both nested views.

## Contextual Floating Action

The shared floating `+` button is registered by the active page and rendered by the app layout.

Current behavior:

- Dashboard: add transaction
- Transactions: add transaction
- Budgets: hidden; section creation is available from the Plan view
- Accounts: add account
- Categories: add section or add category, depending on whether any sections exist
- Profile and Settings: hidden unless a page registers an action

The action is page-driven so the layout can stay generic.

## Hamburger Menu

The top-bar hamburger menu is available at mobile and desktop widths and
contains:

- Categories
- Profile
- Settings
- Logout

Categories links to `/categories`; Profile and Settings link to `/tools/profile`
and `/tools/settings`. Logout uses the existing authentication flow. Selecting
a destination closes the menu and navigates without carrying month, period, or
filter query parameters. `/tools` redirects to `/tools/settings` for existing
bookmarks.

## Route Guidelines

- Use links for navigation.
- Use buttons for actions.
- Preserve month in app navigation where relevant.
- Keep route-level logic in pages or layouts, not low-level components.
- Avoid duplicating navigation config when a shared nav source already exists.

The local Vite server serves the SPA during development. Direct navigation and refreshes of nested routes should be covered by local browser tests.
