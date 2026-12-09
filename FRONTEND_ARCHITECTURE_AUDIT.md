# Frontend Architecture Audit

**Repository:** `dwmc-web`  
**Branch:** `feat/visual-design-refinement`  
**Audit date:** 2026-12-08  
**Scope:** Initial read-only architecture review plus implementation follow-ups for F-02, F-03, and F-04. The follow-ups preserve existing application behavior while improving shared form associations, import structure, and dependency checks.

## Executive summary

The frontend has a clear, practical feature-slice architecture. The backend remains authoritative for domain and financial rules, TanStack Query owns server state, and page routes are lazy-loaded. The nested Budgets and Transactions layouts have meaningful shared responsibilities and should remain.

No P1 findings were identified. Implementation follow-ups completed F-02, F-03, and F-04: `FormField` now provides typed control associations, import grouping and type-only syntax are lint-enforced, feature entry points are narrower, twelve unused barrel files were removed after graph/reference checks, and the repository has an alias-aware dependency check. F-01 Dashboard query behavior and bundle-size analysis remain separate follow-up work.

The obsolete archive, `AccountType`, starting-balance, and balance-adjustment references searched for in the frontend were absent. This audit does not recommend a rewrite or a generic CRUD/query abstraction.

## Scope, method, and inventory

The audit followed the evidence and cleanup rules in [the Engineering Audit Playbook](./docs/engineering-audit-playbook.md), the boundaries in [Frontend Architecture](./docs/architecture.md), the conventions in [Developer Playbook](./docs/dev-playbook.md), and the component guidance in [Design System](./docs/design-system.md). It included repository-wide path/reference inventories and focused implementation/consumer checks across routing, feature hooks, imports/exports, shared components, tests, and stories.

The initial inventory counts use tracked files from `git ls-files src`; dependency graph figures below compare the initial and final source-only scans. “Reviewed source files” means files included in the repository-wide inventory/search scope; it does **not** mean every file was read line by line. Component/hook/page counts are path-based module counts, not AST counts of React declarations.

| Inventory item                  |                                                   Count | Counting method and qualification                                                                                 |
| ------------------------------- | ------------------------------------------------------: | ----------------------------------------------------------------------------------------------------------------- |
| Tracked TypeScript source files |                                                     603 | `.ts` and `.tsx` files under `src`; included in repository-wide inventory/reference searches.                     |
| Component modules               |                                                     151 | `.ts`/`.tsx` under a `components/` directory, excluding tests and stories.                                        |
| Hook modules                    |                                                      49 | `.ts`/`.tsx` under a `hooks/` directory, excluding tests.                                                         |
| Page and layout modules         |                                                      18 | `.tsx` under `pages/` or `layouts/`, excluding tests and stories.                                                 |
| `index.ts` / `index.tsx` files  |                                 55 initially; 43 remain | Twelve unreferenced barrel files were confirmed and removed; all remaining index files have graph consumers.      |
| Circular dependencies           | 14 reported violations in 2 clusters initially; 0 final | Final repository-wide Dependency Cruiser check passes, including type-only dependencies.                          |
| Unused files/exports            |                          12 unused barrel files removed | No other production implementation was confirmed unused; symbol-level scans produced substantial false positives. |
| Import-organization issues      |             Automated repository-wide enforcement added | ESLint autofix now groups imports, sorts specifiers, merges duplicates, and enforces type-only imports.           |

## Findings

### F-01 — Defer Dashboard transaction-option queries until needed

**Priority:** P2

**Current implementation and evidence:** [DashboardPage.tsx](./src/features/dashboard/pages/DashboardPage.tsx#L40) calls `useTransactionOptions()` on the Dashboard route. That hook starts account and section queries ([use-transaction-options.ts](./src/features/transactions/hooks/use-transaction-options.ts#L5)). The options state is constructed in [DashboardPage.tsx](./src/features/dashboard/pages/DashboardPage.tsx#L74) while the transaction dialog is closed.

**Actual consumer:** The Dashboard uses the options for transaction create/edit interactions, not for rendering its ordinary summary. React Query caching can avoid a network request in some visits, so this is an eager query dependency rather than a claim that every visit always makes two requests.

**Recommendation:** Enable the options queries only while the create/edit dialog is open, or move their ownership into a dialog subtree mounted only for that workflow. Preserve existing loading, retry, and edit behavior.

**Illustrative change:**

```tsx
// Current shape: options are requested for the whole Dashboard lifetime.
const transactionOptions = useTransactionOptions()

// Desired shape: query is enabled only for the transaction workflow.
const transactionOptions = useTransactionOptions({ enabled: isTransactionDialogOpen })
```

The API is illustrative; use the repository's existing query-hook conventions rather than adding a generic query abstraction.

**Benefit:** Avoids unrelated account/section query work and loading/error state on Dashboard-only visits.  
**Complexity / regression risk:** Low–medium; query enablement and dialog lifecycle must remain coordinated.  
**Required coverage:** Verify the Dashboard alone does not start option queries; opening create/edit loads them; cached options remain usable; loading and API errors remain recoverable.

### F-02 — Make `FormField` control associations reliable

**Priority:** P2
**Status:** Implemented.

**Finding at audit time:** [FormField.tsx](./src/components/form/FormField.tsx#L26) rendered labels, descriptions, and error IDs, but did not ensure that its child control received the corresponding associations. [CurrencyInput.tsx](./src/components/form/CurrencyInput.tsx#L190) and other composed fields owned similar control-level wiring.

**Resolution:** `FormField` now uses a typed render prop to provide the control ID, label association, deduplicated `aria-describedby`, invalid, required, and disabled state. Native controls receive those props directly; custom controls map them to their focusable trigger/input, while grouped controls retain `Fieldset`/`FieldLegend` semantics. Built-in field wrappers and direct compositions were migrated, including responsive selection drawers. Caller-provided names and invalid states are preserved, and dynamic error removal clears stale references.

**Coverage:** Behavioral tests cover labels, descriptions, errors, deduplicated external IDs, dynamic error removal, required/disabled state, custom controls, multiple fields, and representative native and custom field components. Storybook documents native and custom render-prop compositions and field states. Design-system and developer documentation describe when to use `FormField` versus lower-level field primitives.

**Benefit:** Reduces the chance of inaccessible custom forms and avoids repeating association logic across controls.  
**Complexity / regression risk:** Medium; changing a shared field API can affect many forms.

### F-03 — Standardize import groups and feature boundaries

**Priority:** P3  
**Status:** Implemented.

[eslint.config.js](./eslint.config.js) configures `simple-import-sort` for React/React-related packages, other external packages, `@/app`, shared components, features, shared domain/utilities, and relative imports. It also enforces inline type specifiers when mixed with runtime imports, standalone type-only imports otherwise, duplicate-import merging, and unused-import errors. The existing lint-staged command runs ESLint autofix and Prettier for changed TypeScript files.

Feature roots now expose focused APIs. Cross-feature consumers use scoped entry points for genuine dependencies such as budget query keys, while feature-local code can use local modules. Twelve unreferenced barrel files were removed; category/account component barrels and transaction/budget entry points were narrowed to observed consumers. The router retains direct lazy page/route imports to preserve route-level code splitting.

[.dependency-cruiser.cjs](./.dependency-cruiser.cjs) blocks cross-feature private imports, application imports of private feature modules (except the route loader), and shared runtime imports into features. The repository-wide check includes application code, tests, stories, and E2E TypeScript.

### F-04 — Enforce a reproducible TypeScript dependency check

**Priority:** P3 (tooling)  
**Status:** Implemented.

`dependency-cruiser` is configured with `tsconfig.app.json` alias resolution and `tsPreCompilationDeps: 'specify'`, so type-only dependencies participate in cycle checks. The new `npm run check:dependencies` command is included in `npm run validate`. It analyzes the repository, including dynamic route imports, E2E tests, and Storybook, and enforces cycle and dependency-boundary rules.

The source-only baseline was 604 modules and 2,204 dependency edges; it had 14 cycle violations across two clusters, 18 dynamic edges, 1,068 alias edges, and no unresolved internal aliases. The final source-only graph has 592 modules and 2,086 edges, 18 dynamic edges, 1,061 alias edges, no unresolved aliases, and no cycle edges or dependency violations. The twelve-module reduction corresponds to the confirmed unused barrel files removed; the edge count also fell after narrowing exports and imports.

An attempted unused-export scan was not adopted: it reported 872 candidates, including known false positives for barrel re-exports and lazy named route exports. That output was treated as a candidate list, not proof; removals were based on graph and repository-reference evidence.

## Keep: abstractions and boundaries supported by evidence

- **`TransactionItem` is a domain adapter, not a redundant forwarder.** It maps a `Transaction` to row labels, handles missing account/category relations, and adapts `onEdit(transaction)` to the row callback ([TransactionItem.tsx](./src/features/transactions/components/TransactionItem.tsx#L17)). Production usage is in [TransactionList.tsx](./src/features/transactions/components/TransactionList.tsx#L61). The Dashboard uses [TransactionRow](./src/features/transactions/components/TransactionRow.tsx) directly with a different summary-transaction shape in [RecentTransactionsCard.tsx](./src/features/dashboard/components/RecentTransactionsCard.tsx#L21). Keep both; consolidating them would either duplicate adapters or add unnecessary configurability.
- **Lazy routes and nested layouts are justified.** Route-level lazy imports remain in [router.tsx](./src/app/router/router.tsx#L18). The shared [TransactionsLayout.tsx](./src/features/transactions/layouts/TransactionsLayout.tsx#L43) owns state shared by Overview and History, while Budgets similarly shares month-scoped data and navigation. Do not split these layouts solely to reduce line counts.
- **Cross-feature invalidation is explicit for real data dependencies.** Transaction changes affect accounts, budgets, and Dashboard data; category deletion affects related views. Keep explicit invalidation and its tests for now rather than introducing a generic CRUD or global cache coordinator. The current concern is dependency visibility, not evidence of incorrect invalidation.
- **Shared field primitives and finance selection badges have genuine cross-feature use.** `Field`/`FormField` are used by shared controls; `FinanceSelectionBadge` is used by Dashboard, Budgets, and selection fields. Keep these shared instead of moving them into a single feature.
- **Accessibility foundations are present.** Visible focus styling exists in [globals.css](./src/styles/globals.css#L10); reduced-motion handling exists in [utilities.css](./src/styles/utilities.css#L48); [SkipLink.tsx](./src/components/layout/SkipLink.tsx#L6) is used by both application layouts. The `FormField` association concern above is a targeted gap, not a reason to redesign the field system.

## Dead and obsolete code

A repository-wide search of the current frontend source/configuration/docs/tests found no remaining references to the retired archive/soft-delete model, `isArchived`, `includeArchived`, `AccountType`, `startingBalance`, balance adjustments, or the named obsolete period/budget-navigation concepts. Twelve unreferenced barrel files were confirmed using the dependency graph and repository-wide searches, then removed. Confirmed unused re-exports were removed or narrowed in feature entry points; no additional production component or hook implementation was removed.

`TransactionItem`'s “Deleted account” fallback is intentional: transaction history can outlive an account relation. It is not obsolete archive code and should remain.

## Performance and validation

The router preserves route-level lazy loading; the final dependency graph still contains all **18** dynamic imports, and page-specific chunks remain in the production build. Comparing the committed pre-refactor checkout with the final checkout using the same installed runtime dependencies:

| Bundle metric            |      Baseline |         Final |
| ------------------------ | ------------: | ------------: |
| JavaScript assets        |            60 |            74 |
| JavaScript emitted bytes |  1,523.87 KiB |  1,740.50 KiB |
| CSS assets / bytes       | 1 / 86.23 KiB | 1 / 86.23 KiB |
| Largest asset            |    197.98 KiB |    197.98 KiB |

The final build emits 14 additional JavaScript chunks and **216.63 KiB (14.2%)** more aggregate raw JavaScript, while the largest asset is unchanged and remains below the **500 KiB** threshold. Route-level lazy imports remain intact, but this chunk-layout increase should be considered when evaluating future bundle changes.

`npm run validate` passed formatting, ESLint, dependency analysis, TypeScript build/type-check, unit and Storybook-interaction tests, production build, and Storybook build. Results:

- Unit and Storybook-interaction suite: **283 test files, 1,478 tests passed**.
- Dependency analysis: **680 modules, 2,189 dependencies**, no cycles or boundary violations, and no unresolved aliases.
- Production and Storybook builds: passed.
- The prior application bundle profile passed with no application asset above 500 KiB. Storybook builds successfully but Vite reports static Storybook chunks above 500 KiB; no bundle comparison was run for F-02.

The full Playwright suite passed: **85/85 tests**. The two Settings tests now use the accessible Theme selector, covering the desktop combobox and mobile selection drawer, including persistence after refresh. The budget primary-action test now verifies section-scoped creation on Plan and the absence of creation actions on Remaining; the shared authenticated fixture supports month-filtered budget sections, cursor-pagination envelopes, and budget-to-section relationships. The four application accessibility tests passed separately (**4/4**).

## Incremental refactoring roadmap

1. **Dead code and obsolete infrastructure:** The twelve unused barrels and confirmed unused re-exports were removed. Do not infer more dead code from the unreliable symbol-scan candidates; require consumer evidence.
2. **Imports and public APIs:** F-03 and F-04 are implemented. Keep ESLint autofix and `npm run check:dependencies` in the quality gate, preserve route-level lazy imports, and maintain focused public entry points.
3. **Wrappers and component layers:** No removal is recommended for `TransactionItem`; retain the domain adapter and `TransactionRow`. Do not consolidate components merely to reduce small amounts of JSX.
4. **Design-system consistency and accessibility:** F-02 is implemented. Keep using the `FormField` render prop for simple fields and preserve lower-level group semantics; do not redesign the design system. F-01 remains a separate query-lifecycle follow-up.
5. **State, queries, and cache:** Gate Dashboard transaction-option queries on dialog use. Keep explicit, tested cross-feature invalidation until a measurable duplication problem justifies a narrower shared contract.
6. **Pages, layouts, and performance:** Keep the existing Transactions/Budgets layouts and lazy routes. Revisit only if profiling or additional feature growth demonstrates a concrete problem; the current bundle profile shows no over-threshold asset.

## Audit disposition

**READY TO CLOSE for the F-02 implementation follow-up** — `npm run validate`, the full Playwright suite, and the application accessibility tests all pass. F-01 remains a separately documented P2 follow-up, and bundle-size analysis remains a separate performance task. F-03/F-04 are implemented and retain their prior validation results.
