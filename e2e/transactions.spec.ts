import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { chooseOption, selectDate } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

type Transaction = {
    id: string
    type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
    amount: number
    date: string
    merchant: string | null
    note: string | null
    accountId: string | null
    fromAccountId: string | null
    toAccountId: string | null
    categoryId: string | null
    createdAt: string
    updatedAt: string
    account?: {
        id: string
        name: string
        isSystem: boolean
        color: string
        icon: string
    } | null
}

type Account = {
    id: string
    name: string
    isSystem: boolean
    currentBalance: number
    goal: number | null
    color: string
    icon: string
    createdAt: string
    updatedAt: string
}

const timestamp = '2026-01-01T00:00:00.000Z'

const createAccount = (
    id: string,
    name: string,
    currentBalance: number,
    isSystem = false,
): Account => ({
    id,
    name,
    isSystem,
    currentBalance,
    goal: null,
    color: 'primary',
    icon: 'wallet',
    createdAt: timestamp,
    updatedAt: timestamp,
})

const createTransaction = (id: string, overrides: Partial<Transaction> = {}): Transaction => ({
    id,
    type: 'EXPENSE',
    amount: 25,
    date: '2026-01-15',
    merchant: 'Test transaction',
    note: null,
    accountId: 'checking',
    fromAccountId: null,
    toAccountId: null,
    categoryId: 'category-uncategorized',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
})

const monthOf = (date: string) => date.slice(0, 7)

const setupTransactionApi = async (
    page: Parameters<typeof mockAuthenticatedSession>[0],
    initialTransactions: Transaction[] = [],
    options: {
        failCreate?: boolean
        failDelete?: boolean
        deletePending?: Promise<void>
        onDeleteRequest?: () => void
        checkingAccountName?: string
        accounts?: Account[]
        onCreateRequest?: (body: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => void
    } = {},
) => {
    const accounts = options.accounts ?? [
        createAccount('checking', options.checkingAccountName ?? 'Checking', 1000),
        createAccount('savings', 'Savings', 500),
    ]
    const transactions = [...initialTransactions]
    let nextId = 1

    const getBalance = (account: Account) => {
        let balance = account.currentBalance
        for (const transaction of transactions) {
            if (transaction.type === 'INCOME' && transaction.accountId === account.id)
                balance += transaction.amount
            if (transaction.type === 'EXPENSE' && transaction.accountId === account.id)
                balance -= transaction.amount
            if (transaction.type === 'TRANSFER' && transaction.fromAccountId === account.id)
                balance -= transaction.amount
            if (transaction.type === 'TRANSFER' && transaction.toAccountId === account.id)
                balance += transaction.amount
        }
        return balance
    }

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, async (route) => {
        const data = accounts.map((account) => ({
            ...account,
            currentBalance: getBalance(account),
        }))
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data }),
        })
    })

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [
                    {
                        id: 'section-other',
                        name: 'Other',
                        color: 'secondary',
                        isSystem: true,
                        createdAt: timestamp,
                        updatedAt: timestamp,
                        categories: [
                            {
                                id: 'category-uncategorized',
                                name: 'Uncategorized',
                                icon: 'coins',
                                sectionId: 'section-other',
                                isSystem: true,
                                createdAt: timestamp,
                                updatedAt: timestamp,
                            },
                        ],
                    },
                ],
                nextCursor: null,
            }),
        }),
    )

    await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [] }),
        }),
    )

    await page.route(/\/api\/v1\/summary\/monthly(?:\?.*)?$/, (route) => {
        const url = new URL(route.request().url())
        const month = url.searchParams.get('month') ?? '2026-01'
        const [year, monthNumber] = month.split('-').map(Number)
        const monthTransactions = transactions.filter(
            (transaction) => monthOf(transaction.date) === month,
        )
        const total = (type: Transaction['type']) =>
            monthTransactions
                .filter((transaction) => transaction.type === type)
                .reduce((sum, transaction) => sum + transaction.amount, 0)
        const recentTransactions = monthTransactions.slice(0, 5).map((transaction) => {
            const account = accounts.find(({ id }) => id === transaction.accountId)
            return account
                ? {
                      ...transaction,
                      account: {
                          id: account.id,
                          name: account.name,
                          isSystem: account.isSystem,
                          color: account.color,
                          icon: account.icon,
                      },
                  }
                : transaction
        })
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: {
                    month,
                    period: {
                        startDate: `${month}-01`,
                        endDate: new Date(Date.UTC(year, monthNumber, 0))
                            .toISOString()
                            .slice(0, 10),
                    },
                    totals: {
                        incomeTotal: total('INCOME'),
                        expenseTotal: total('EXPENSE'),
                        transferTotal: total('TRANSFER'),
                        netTotal: total('INCOME') - total('EXPENSE'),
                        transactionCount: monthTransactions.length,
                    },
                    topExpenseCategories: [],
                    topIncomeCategories: [],
                    accountBreakdown: [],
                    recentTransactions,
                },
            }),
        })
    })

    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            if (options.failCreate) {
                return route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: {
                            code: 'INTERNAL_ERROR',
                            message: 'Unable to save transaction',
                        },
                    }),
                })
            }
            const body = (await route.request().postDataJSON()) as Omit<
                Transaction,
                'id' | 'createdAt' | 'updatedAt'
            >
            options.onCreateRequest?.(body)
            const transaction = createTransaction(`transaction-${nextId++}`, body)
            transactions.push(transaction)
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: transaction }),
            })
        }

        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const startDate = url.searchParams.get('startDate')
        const endDate = url.searchParams.get('endDate')
        const search = url.searchParams.get('search')
        const type = url.searchParams.get('type')
        const accountId = url.searchParams.get('accountId')
        const categoryId = url.searchParams.get('categoryId')
        const pageNumber = Number(url.searchParams.get('page') ?? 1)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 25)
        const filteredTransactions = transactions.filter(
            (transaction) =>
                (!month || monthOf(transaction.date) === month) &&
                (!startDate || transaction.date >= startDate) &&
                (!endDate || transaction.date <= endDate) &&
                (!search ||
                    transaction.merchant?.includes(search) ||
                    transaction.note?.includes(search)) &&
                (!type || transaction.type === type) &&
                (!accountId || transaction.accountId === accountId) &&
                (!categoryId || transaction.categoryId === categoryId),
        )
        const data = filteredTransactions
            .slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
            .map((transaction) => {
                const account = accounts.find(({ id }) => id === transaction.accountId)
                return account
                    ? {
                          ...transaction,
                          account: {
                              id: account.id,
                              name: account.name,
                              isSystem: account.isSystem,
                              color: account.color,
                              icon: account.icon,
                          },
                      }
                    : transaction
            })
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data,
                meta: {
                    page: pageNumber,
                    pageSize,
                    total: filteredTransactions.length,
                    totalPages: Math.ceil(filteredTransactions.length / pageSize),
                },
            }),
        })
    })

    await page.route(/\/api\/v1\/transactions\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop() as string
        const transactionIndex = transactions.findIndex((item) => item.id === id)
        const transaction = transactions[transactionIndex]
        if (!transaction) return route.fulfill({ status: 404 })

        if (route.request().method() === 'PATCH') {
            Object.assign(transaction, await route.request().postDataJSON(), {
                updatedAt: timestamp,
            })
        } else if (route.request().method() === 'DELETE') {
            options.onDeleteRequest?.()
            if (options.failDelete) {
                return route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: {
                            code: 'INTERNAL_ERROR',
                            message: 'Unable to delete transaction',
                        },
                    }),
                })
            }
            if (options.deletePending) await options.deletePending
            transactions.splice(transactionIndex, 1)
            return route.fulfill({ status: 204 })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: transaction }),
        })
    })

    return { accounts, transactions }
}

const login = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.waitForURL(/\/dashboard/)
}

test('normalizes legacy links and shares month and filter state between Overview and History', async ({
    page,
}) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)
    await page.goto(
        '/transactions/list?period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&page=3&source=test',
    )
    await expect.poll(() => new URL(page.url()).searchParams.get('month')).toBe('2026-11')
    const normalizedUrl = new URL(page.url())
    expect(normalizedUrl.searchParams.has('period')).toBe(false)
    expect(normalizedUrl.searchParams.has('week')).toBe(false)
    expect(normalizedUrl.searchParams.has('page')).toBe(false)

    await expect(page.getByRole('navigation', { name: 'Transactions views' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'History' })).toHaveAttribute(
        'aria-current',
        'page',
    )
    await expect(page.getByLabel('Go to previous month')).toBeVisible()
    await expect(
        page.getByRole('button', {
            name: 'Open transaction filters: November 2026, 2 active filters',
        }),
    ).toBeVisible()

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'Overview' })
        .click()
    await expect(page).toHaveURL(
        '/transactions?source=test&month=2026-11&search=coffee&type=EXPENSE',
    )
    await expect(page.getByRole('heading', { name: 'Transaction insights' })).toBeVisible()
    await expect(page.getByText('0 transactions')).toBeVisible()

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'History' })
        .click()
    await expect(page).toHaveURL(
        '/transactions/list?source=test&month=2026-11&search=coffee&type=EXPENSE',
    )
    await expect(page.getByText('No transactions found')).toBeVisible()
})

test('applies transaction filters without changing month or issuing draft requests', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 10, 30, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [
        createTransaction('inside-match', {
            date: '2026-11-25',
            merchant: 'coffee shop',
        }),
        createTransaction('inside-other', {
            date: '2026-11-26',
            merchant: 'fuel',
        }),
        createTransaction('outside-match', {
            date: '2026-12-01',
            merchant: 'coffee shop',
        }),
    ])
    const transactionRequests: URL[] = []
    page.on('request', (request) => {
        const url = new URL(request.url())
        if (request.method() === 'GET' && url.pathname.endsWith('/api/v1/transactions')) {
            transactionRequests.push(url)
        }
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-11')
    await expect(page.getByText('coffee shop')).toBeVisible()
    await expect(page.getByText('fuel')).toBeVisible()
    expect(transactionRequests).toHaveLength(1)

    await page.getByRole('button', { name: 'Open transaction filters: November 2026' }).click()
    const dialog = page.getByRole('dialog', { name: 'Filters' })
    await expect(dialog.getByLabel('Month')).toBeHidden()
    await expect(dialog.getByLabel('Year')).toBeHidden()
    await chooseOption(page, 'Type', 'Expense')
    await dialog.getByLabel('Search').fill('coffee')

    expect(transactionRequests).toHaveLength(1)
    await dialog.getByRole('button', { name: 'Apply' }).click()

    await expect(page).toHaveURL('/transactions/list?month=2026-11&search=coffee&type=EXPENSE')
    await expect(page.getByText('coffee shop')).toBeVisible()
    await expect(page.getByText('fuel')).not.toBeVisible()
    await expect(page.getByText('1 transaction')).toBeVisible()
    expect(transactionRequests).toHaveLength(2)
    expect(transactionRequests[1]?.searchParams.get('month')).toBe('2026-11')
    expect(transactionRequests[1]?.searchParams.has('startDate')).toBe(false)
    expect(transactionRequests[1]?.searchParams.has('endDate')).toBe(false)
    expect(transactionRequests[1]?.searchParams.get('search')).toBe('coffee')
    expect(transactionRequests[1]?.searchParams.get('type')).toBe('EXPENSE')
})

test('keeps the active filter indicator synchronized with applied URL filters', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 10, 30, 12) })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)
    await page.goto('/transactions/list?month=2026-11')

    const monthTrigger = page.locator('button[aria-label^="Open transaction filters:"]')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026',
    )
    await expect(monthTrigger.getByText('1', { exact: true })).toHaveCount(0)

    await monthTrigger.focus()
    await page.keyboard.press('Enter')
    let dialog = page.getByRole('dialog', { name: 'Filters' })
    await expect(dialog).toBeVisible()
    await chooseOption(page, 'Type', 'Expense')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026',
    )
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 1 active filter',
    )
    await expect(monthTrigger).toContainText('1')

    await monthTrigger.click()
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 2 active filters',
    )

    await page.getByLabel('Go to next month').click()
    await expect(page).toHaveURL('/transactions/list?month=2026-12&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.reload()
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.goBack()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 2 active filters',
    )
    await page.goForward()
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'Overview' })
        .click()
    await expect(page).toHaveURL('/transactions?month=2026-12&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'History' })
        .click()

    await monthTrigger.focus()
    await page.keyboard.press('Enter')
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('button', { name: 'Reset' }).click()
    await expect(dialog.getByRole('combobox', { name: 'Type' })).toHaveText('All')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )

    await monthTrigger.click()
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('button', { name: 'Reset' }).click()
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-12')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026',
    )
    await expect(monthTrigger.getByText('1', { exact: true })).toHaveCount(0)
})

test('month navigation supports browser back and forward', async ({ page }) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions?month=2026-11&search=coffee&type=EXPENSE')
    await page.getByLabel('Go to next month').click()
    await expect(page).toHaveURL('/transactions?month=2026-12&search=coffee&type=EXPENSE')

    await page.goBack()
    await expect(page).toHaveURL('/transactions?month=2026-11&search=coffee&type=EXPENSE')
    await page.goForward()
    await expect(page).toHaveURL('/transactions?month=2026-12&search=coffee&type=EXPENSE')
})

test('creates and deletes an expense while keeping the account balance synchronized', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('heading', { name: 'Transactions', exact: true }).waitFor()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByLabel('Amount').fill('75')
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByLabel('Merchant (optional)').fill('Coffee shop')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('Coffee shop')).toBeVisible()
    await page.goto('/dashboard?month=2026-01')
    await expect(page.getByText('Coffee shop')).toBeVisible()

    await page.goto('/accounts')
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /925/ })).toBeVisible()

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Coffee shop/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete transaction' }).click()
    await expect(page.getByText('Coffee shop')).not.toBeVisible()

    await page.goto('/dashboard?month=2026-01')
    await expect(page.getByText('Coffee shop')).not.toBeVisible()

    await page.goto('/accounts')
    await expect(
        page.locator('.text-3xl.font-semibold').filter({ hasText: /1,000|1\s*000/ }),
    ).toBeVisible()
})

test('uses the renamed default account only for new income and expense transactions', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    const defaultAccount = createAccount('default-account', 'Household account', 1000, true)
    const ordinaryAccount = createAccount('travel-account', 'Travel account', 500)
    const submitted: Array<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>> = []

    await mockAuthenticatedSession(page)
    await setupTransactionApi(
        page,
        [
            createTransaction('deleted-account-history', {
                merchant: 'Deleted account purchase',
                accountId: null,
            }),
        ],
        {
            accounts: [defaultAccount, ordinaryAccount],
            onCreateRequest: (body) => submitted.push(body),
        },
    )
    await login(page)
    await page.goto('/transactions/list?month=2026-01')

    await page.getByTestId('primary-action-button').click()
    const expenseDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(
        expenseDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toBeVisible()
    await chooseOption(page, 'Account', 'Travel account')
    await expenseDialog.getByLabel('Amount').fill('25')
    await expenseDialog.getByRole('button', { name: 'Save' }).click()
    await expect.poll(() => submitted.length).toBe(1)
    expect(submitted[0]).toMatchObject({
        type: 'EXPENSE',
        accountId: ordinaryAccount.id,
    })

    await page.getByTestId('primary-action-button').click()
    const incomeDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(
        incomeDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toBeVisible()
    await chooseOption(page, 'Type', 'Income')
    await incomeDialog.getByLabel('Amount').fill('50')
    await incomeDialog.getByRole('button', { name: 'Save' }).click()
    await expect.poll(() => submitted.length).toBe(2)
    expect(submitted[1]).toMatchObject({
        type: 'INCOME',
        accountId: defaultAccount.id,
    })

    await page.getByTestId('primary-action-button').click()
    const transferDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await chooseOption(page, 'Type', 'Transfer')
    await expect(
        transferDialog.getByRole('button', { name: 'From account: Select account' }),
    ).toBeVisible()
    await expect(
        transferDialog.getByRole('button', { name: 'To account: Select account' }),
    ).toBeVisible()
    expect(submitted).toHaveLength(2)
    await transferDialog.getByRole('button', { name: 'Close transaction dialog' }).click()

    await page.getByRole('button', { name: /Deleted account purchase/ }).click()
    const historicalDialog = page.getByRole('dialog', { name: 'Edit transaction' })
    await expect(
        historicalDialog.getByRole('button', { name: 'Account: Deleted account' }),
    ).toBeVisible()
    await expect(
        historicalDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toHaveCount(0)
})

test('shows validation feedback and keeps the transaction form usable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog.getByText('Amount must be greater than 0')).toBeVisible()
    await expect(dialog).toBeVisible()
})

test('shows an understandable API error without closing the transaction form', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [], { failCreate: true })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByLabel('Amount').fill('25')
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByLabel('Merchant (optional)').fill('Preserved purchase')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(dialog.getByRole('alert')).toContainText(/unable to save transaction/i)
    await expect(dialog).toBeVisible()
    await expect(dialog.getByLabel('Amount')).toHaveValue(/25/)
    await expect(dialog.getByLabel('Merchant (optional)')).toHaveValue('Preserved purchase')
    await expect(dialog.getByRole('button', { name: /Account: Checking/i })).toContainText(
        /checking/i,
    )
})

test('keeps the delete confirmation open and reports delete failures', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [createTransaction('transaction-1')], { failDelete: true })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Test transaction/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()

    const confirmation = page.getByRole('alertdialog')
    const confirmButton = confirmation.getByRole('button', { name: 'Delete transaction' })
    await confirmButton.click()

    await expect(confirmation).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Unable to delete transaction')
    await expect(confirmButton).toBeEnabled()
})

test('keeps delete confirmation pending and prevents duplicate confirmation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    let deleteRequestCount = 0
    let releaseDelete!: () => void
    const deletePending = new Promise<void>((resolve) => {
        releaseDelete = resolve
    })
    await setupTransactionApi(page, [createTransaction('transaction-1')], {
        deletePending,
        onDeleteRequest: () => {
            deleteRequestCount += 1
        },
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Test transaction/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()
    const confirmation = page.getByRole('alertdialog')
    const confirmButton = confirmation.getByRole('button', { name: 'Delete transaction' })
    await confirmButton.click()

    const pendingButton = confirmation.getByRole('button', { name: 'Deleting...' })
    await expect(pendingButton).toBeDisabled()
    await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(confirmation).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(confirmation).toBeVisible()
    await expect(confirmation).toHaveCSS('opacity', '1')
    await expect(pendingButton.click({ timeout: 1000 })).rejects.toThrow()
    await expect.poll(() => deleteRequestCount).toBe(1)

    releaseDelete()
    await expect(confirmation).not.toBeVisible()
    expect(deleteRequestCount).toBe(1)
})

test('creates a transfer and synchronizes both account balances', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await chooseOption(page, 'Type', 'Transfer')
    await dialog.getByLabel('Amount').fill('100')
    await chooseOption(page, 'From account', 'Checking')
    await chooseOption(page, 'To account', 'Savings')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(
        page
            .getByRole('list', { name: 'Transactions', exact: true })
            .getByText('TRANSFER', { exact: true }),
    ).toBeVisible()
    await page.goto('/accounts')
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /900/ })).toBeVisible()
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /600/ })).toBeVisible()
})

test('moves a transaction from May to June through the edit workflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [
        createTransaction('month-transaction', { date: '2026-05-31', merchant: 'May expense' }),
    ])
    await login(page)

    await page.goto('/transactions/list?month=2026-05')
    await expect(page.getByText('May expense')).toBeVisible()
    await page.getByRole('button', { name: /May expense/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit transaction' })
    await selectDate(page, dialog, '2026-06-01')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('May expense')).not.toBeVisible()
    await page.goto('/transactions/list?month=2026-06')
    await expect(page.getByText('May expense')).toBeVisible()
})

test('keeps long transaction content and the dialog within supported viewports', async ({
    page,
}) => {
    const longMerchant = 'MerchantName'.repeat(10)
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [createTransaction('long-label', { merchant: longMerchant })], {
        checkingAccountName: 'Household chequing account for everyday and recurring expenses',
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByText(longMerchant)).toBeVisible()

    for (const width of [320, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 })
        await expect
            .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
            .toBeLessThanOrEqual(width)

        await expect(page.getByRole('list', { name: 'Transactions', exact: true })).toBeVisible()
        const itemBox = await page
            .getByText(longMerchant)
            .locator('xpath=ancestor::li[1]')
            .boundingBox()
        expect(itemBox).not.toBeNull()
        expect(itemBox?.width).toBeLessThanOrEqual(width)

        await page.getByRole('button', { name: 'Add transaction' }).click()
        const dialog = page.getByRole('dialog', { name: 'New Transaction' })
        const dialogBox = await dialog.boundingBox()
        expect(dialogBox).not.toBeNull()
        expect(dialogBox?.x).toBeGreaterThanOrEqual(0)
        expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(width)
        const handle = dialog.locator('[data-drawer-handle]')
        if (width >= 1024) {
            await expect(handle).toBeHidden()
            expect(
                Math.abs((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0) / 2 - width / 2),
            ).toBeLessThan(1)
        } else {
            await expect(handle).toBeVisible()
        }
        await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    }
})
