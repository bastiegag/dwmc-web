import { expect, test } from '@playwright/test'
import { mockAuthenticatedSession } from './auth-fixtures.js'
import { chooseOption, waitForDrawerAnimation } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

const accountBalanceAdjustmentsEnabled = process.env.VITE_ACCOUNT_BALANCE_ADJUSTMENTS === 'true'

test('authenticated users can create an account and record an expense', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    let account: {
        id: string
        name: string
        type: 'CHECKING'
        startingBalance: number
        currentBalance: number
        goal: number | null
        color: string
        icon: string
        isArchived: boolean
        createdAt: string
        updatedAt: string
    } | null = null
    let expenseAmount = 0

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                type?: 'CHECKING'
                startingBalance?: number
                goal?: number | null
                color: string
                icon: string
            }
            const now = '2026-01-01T00:00:00.000Z'
            account = {
                id: 'account-1',
                name: body.name,
                type: body.type ?? 'CHECKING',
                startingBalance: body.startingBalance ?? 0,
                currentBalance: body.startingBalance ?? 0,
                goal: body.goal ?? null,
                color: body.color,
                icon: body.icon,
                isArchived: false,
                createdAt: now,
                updatedAt: now,
            }
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: account }),
            })
        }

        const current = account
            ? { ...account, currentBalance: account.startingBalance - expenseAmount }
            : null
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: current ? [current] : [] }),
        })
    })

    await page.route(/\/api\/v1\/accounts\/[^/]+$/, async (route) => {
        if (route.request().method() === 'PATCH' && account) {
            const updates = (await route.request().postDataJSON()) as Partial<
                NonNullable<typeof account>
            >
            account = { ...account, ...updates }
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: account }),
            })
        }

        return route.fulfill({ status: 405 })
    })

    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                type: string
                amount: number
                accountId: string
            }
            expenseAmount = body.type === 'EXPENSE' ? body.amount : 0
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        id: 'transaction-1',
                        ...body,
                        date: '2026-01-01',
                        merchant: null,
                        note: null,
                        fromAccountId: null,
                        toAccountId: null,
                        categoryId: null,
                        isArchived: false,
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [],
                meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
            }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')

    await page.goto('/accounts')
    await expect(page.getByRole('heading', { name: 'Accounts', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    await page.getByLabel('Account name').fill('Daily Checking')
    await page.getByLabel(/Starting balance/i).fill('1250')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page.getByText('Daily Checking')).toBeVisible()
    await expect(
        page
            .locator('.text-3xl.font-semibold')
            .filter({ hasText: /1,250\.00|1\s*250,00|1\s*250\.00/ }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Edit Daily Checking' }).click()
    const editAccountDialog = page.getByRole('dialog', { name: 'Edit account' })
    await editAccountDialog.getByLabel('Account name').fill('Daily Chequing')
    await editAccountDialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: 'Daily Chequing' })).toBeVisible()

    await page.goto('/transactions')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const transactionDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await page.getByLabel('Amount').fill('75')
    await chooseOption(page, 'Account', 'Daily Chequing')
    await transactionDialog.getByLabel('Merchant (optional)').fill('Coffee shop')
    await transactionDialog.getByRole('button', { name: 'Save' }).click()

    await page.goto('/accounts')
    await expect(
        page
            .locator('.text-3xl.font-semibold')
            .filter({ hasText: /1,175\.00|1\s*175,00|1\s*175\.00/ }),
    ).toBeVisible()
})

test('hides balance adjustment actions and history requests when the feature is disabled', async ({
    page,
}) => {
    test.skip(accountBalanceAdjustmentsEnabled, 'The feature is enabled for this browser run.')
    await mockAuthenticatedSession(page)

    const account = {
        id: 'account-adjustments-disabled',
        name: 'No adjustment actions',
        type: 'CHECKING' as const,
        startingBalance: 1000,
        currentBalance: 1250,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }
    let historyRequests = 0

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )
    await page.route(
        /\/api\/v1\/accounts\/account-adjustments-disabled\/balance-adjustments(?:\?.*)?$/,
        (route) => {
            historyRequests += 1
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: [],
                    meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
                }),
            })
        },
    )
    await page.route(/\/api\/v1\/accounts\/account-adjustments-disabled$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: account }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    await page.getByRole('button', { name: 'Edit No adjustment actions' }).click()
    const accountDialog = page.getByRole('dialog', { name: 'Edit account' })
    const balanceRegion = accountDialog.getByRole('region', { name: 'Current account balance' })
    await expect(balanceRegion).toContainText('Current balance')
    await expect(accountDialog.getByLabel(/Starting balance/i)).toBeVisible()
    await expect(accountDialog.getByRole('button', { name: /Adjust balance:/i })).toHaveCount(0)
    await expect(
        accountDialog.getByRole('button', { name: /Balance adjustment history:/i }),
    ).toHaveCount(0)
    await page.waitForLoadState('networkidle')
    expect(historyRequests).toBe(0)
})

test('reconciles an account balance and displays its immutable history', async ({ page }) => {
    test.skip(!accountBalanceAdjustmentsEnabled, 'Enable VITE_ACCOUNT_BALANCE_ADJUSTMENTS to run.')
    await mockAuthenticatedSession(page)

    const now = '2026-01-01T00:00:00.000Z'
    let account = {
        id: 'account-reconcile',
        name: 'Reconciliation account',
        type: 'CHECKING' as const,
        startingBalance: 1000,
        currentBalance: 1250,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        isArchived: false,
        createdAt: now,
        updatedAt: now,
    }
    const adjustments: {
        id: string
        accountId: string
        amount: number
        previousBalance: number
        resultingBalance: number
        note: string | null
        createdAt: string
    }[] = []
    let transactionRequests = 0

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )
    await page.route(/\/api\/v1\/accounts\/[^/]+\/balance-adjustments(?:\?.*)?$/, async (route) => {
        const request = route.request()
        if (request.method() === 'POST') {
            const body = (await request.postDataJSON()) as {
                actualBalance: number
                note?: string | null
            }
            expect(Object.keys(body).sort()).toEqual(['actualBalance', 'note'])
            const previousBalance = account.currentBalance
            account = { ...account, currentBalance: body.actualBalance }
            const adjustment = {
                id: 'adjustment-1',
                accountId: account.id,
                amount: -20,
                previousBalance,
                resultingBalance: body.actualBalance,
                note: body.note ?? null,
                createdAt: now,
            }
            adjustments.unshift(adjustment)
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: { adjustment, currentBalance: account.currentBalance, noOp: false },
                }),
            })
        }

        const url = new URL(request.url())
        const pageNumber = Number(url.searchParams.get('page') ?? 1)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 25)
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: adjustments,
                meta: {
                    page: pageNumber,
                    pageSize,
                    total: adjustments.length,
                    totalPages: Math.ceil(adjustments.length / pageSize),
                },
            }),
        })
    })
    await page.route(/\/api\/v1\/accounts\/[^/]+$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: account }),
        }),
    )
    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        transactionRequests += 1
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [],
                meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
            }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    await page.getByRole('button', { name: 'Edit Reconciliation account' }).click()
    const accountDialog = page.getByRole('dialog', { name: 'Edit account' })
    const startingBalance = accountDialog.getByLabel(/Starting balance/i)
    const startingBalanceBefore = await startingBalance.inputValue()
    await accountDialog.getByRole('button', { name: /Adjust balance:/i }).click()

    const adjustmentDialog = page.getByRole('dialog', { name: 'Adjust balance' })
    await expect(adjustmentDialog).toBeVisible()
    await expect(adjustmentDialog.getByText(/1\s*250,00/)).toBeVisible()
    const actualBalance = adjustmentDialog.getByLabel('Actual balance')
    await actualBalance.click()
    await actualBalance.selectText()
    await actualBalance.type('1230')
    await expect(actualBalance).toHaveValue('1230')
    await expect(adjustmentDialog.getByTestId('balance-correction-preview')).toContainText(/-20,00/)
    await adjustmentDialog.getByLabel('Note (optional)').fill('Bank statement reconciliation')
    await adjustmentDialog.getByRole('button', { name: 'Adjust balance' }).click()

    await expect(adjustmentDialog).toBeHidden()
    await expect(accountDialog.getByText(/1\s*230,00/)).toBeVisible()
    expect(await startingBalance.inputValue()).toBe(startingBalanceBefore)
    expect(account.startingBalance).toBe(1000)
    expect(transactionRequests).toBe(0)

    await accountDialog.getByRole('button', { name: /Balance adjustment history:/i }).click()
    const historyDialog = page.getByRole('dialog', { name: 'Balance adjustment history' })
    await expect(historyDialog.getByText('Bank statement reconciliation')).toBeVisible()
    await expect(historyDialog.getByText(/-20,00/)).toBeVisible()
    await expect(historyDialog.getByText(/1\s*250,00/)).toBeVisible()
    await expect(historyDialog.getByText(/1\s*230,00/)).toBeVisible()
})

test('keeps long account content and dialogs within responsive viewports', async ({ page }) => {
    const account = {
        id: 'account-responsive',
        name: 'Primary household chequing account for everyday expenses',
        type: 'CHECKING' as const,
        startingBalance: 123456789.99,
        currentBalance: -123456789.99,
        goal: null,
        color: 'destructive',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }

    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    await expect(page.getByText(account.name)).toBeVisible()
    for (const width of [320, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true)

        if (width < 1024) {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
        } else {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeHidden()
        }
    }

    await page.setViewportSize({ width: 320, height: 640 })
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'Create account' })
    await expect(dialog).toBeVisible()
    await waitForDrawerAnimation(dialog)
    const dialogBox = await dialog.boundingBox()

    expect(dialogBox).not.toBeNull()
    if (dialogBox) {
        expect(dialogBox.y).toBeGreaterThanOrEqual(0)
        expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(640)
    }
})
