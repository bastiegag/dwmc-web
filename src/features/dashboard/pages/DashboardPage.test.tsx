import { afterEach, describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useQueryClient } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { render, MonthLocationProbe } from '@/test/utils/render'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { server } from '@/test/mocks/server'
import { createTransaction } from '@/test/fixtures/domain'
import { dashboardQueryKeys } from '@/features/dashboard/hooks/use-monthly-summary'
import { PrimaryActionButton } from '@/shared/primary-action'

const RefreshDashboardSummary = () => {
    const queryClient = useQueryClient()

    return (
        <button
            type="button"
            onClick={() => void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all })}
        >
            Refresh dashboard summary
        </button>
    )
}

describe('DashboardPage', () => {
    beforeEach(() => {
        // Ensure apiClient uses the test API URL that MSW uses
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('renders heading and loading state', () => {
        render(<DashboardPage />)
        expect(screen.getByRole('heading', { name: /dashboard/i, level: 1 })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent(/loading summary/i)
    })

    it('defaults Dashboard-created transactions to today, not a historical URL month', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 10, 30, 12))
        const user = userEvent.setup()

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/dashboard?month=2026-05'] },
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        expect(screen.getByLabelText(/Date/)).toHaveTextContent('November 30th, 2026')
    })

    it('shows summary cards when data is present', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        expect(await screen.findByText('Income')).toBeInTheDocument()
        expect(screen.getByText('Expenses')).toBeInTheDocument()
        expect(screen.getByText('Net balance')).toBeInTheDocument()
        expect(screen.getAllByText(/5.*000,00/)).toHaveLength(2)
        expect(screen.getByText(/3.*200,00/)).toBeInTheDocument()
        expect(screen.getByText(/1.*800,00/)).toBeInTheDocument()
        expect(screen.getByText('23 transactions this month')).toBeInTheDocument()
        expect(screen.getByText('Groceries')).toBeInTheDocument()
        expect(screen.getByText('Grocery Store')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /view all transactions/i })).toHaveAttribute(
            'href',
            '/transactions/list?month=2026-06',
        )
    })

    it('shows the empty state for a month with no activity', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 1, 15, 12))
        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-02'] })

        expect(
            await screen.findByRole('heading', { name: /no activity this month/i }),
        ).toBeInTheDocument()
        expect(screen.queryByText('Income')).not.toBeInTheDocument()
    })

    it('shows an error state when the summary request fails and retries successfully', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json(
                    { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Summary unavailable' } },
                    { status: 500 },
                ),
            ),
        )

        render(<DashboardPage />)

        expect(await screen.findByText('Summary unavailable')).toBeInTheDocument()
        server.resetHandlers()
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Income')).toBeInTheDocument()
    })

    it('announces transaction option loading inside the open transaction dialog', async () => {
        const user = userEvent.setup()
        let finishAccountsResponse: () => void = () => {}
        const accountsResponse = new Promise<void>((resolve) => {
            finishAccountsResponse = resolve
        })
        server.use(
            http.get('http://localhost:8787/accounts*', async () => {
                await accountsResponse
                return HttpResponse.json({ data: [] })
            }),
        )

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        expect(await screen.findByText('Loading transaction options...')).toBeInTheDocument()

        finishAccountsResponse()
        await waitFor(() =>
            expect(screen.queryByText('Loading transaction options...')).not.toBeInTheDocument(),
        )
    })

    it('shows and retries account-option errors from the transaction dialog', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/accounts*', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Accounts unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: [] })
            }),
        )

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        expect(await screen.findByText('Accounts unavailable')).toBeInTheDocument()
        expect(screen.getByRole('dialog', { name: 'New Transaction' })).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Retry accounts' }))
        await waitFor(() =>
            expect(screen.queryByText('Accounts unavailable')).not.toBeInTheDocument(),
        )
        expect(requestCount).toBe(2)
    })

    it('keeps visible summary data when a background refresh fails', async () => {
        const user = userEvent.setup()
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        render(
            <>
                <DashboardPage />
                <RefreshDashboardSummary />
            </>,
            { initialEntries: ['/dashboard?month=2026-06'] },
        )

        expect(await screen.findByText('23 transactions this month')).toBeInTheDocument()

        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json(
                    { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Summary unavailable' } },
                    { status: 500 },
                ),
            ),
        )
        await user.click(screen.getByRole('button', { name: 'Refresh dashboard summary' }))

        expect(await screen.findByText('Summary unavailable')).toBeInTheDocument()
        expect(screen.getByText('Income')).toBeInTheDocument()
        expect(screen.getByText('23 transactions this month')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent(/summary refresh failed/i)
    })

    it('uses the current month, ignores stale month parameters, and preserves other URL state', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 10, 30, 12))
        let requestedMonth: string | null = null
        let requestedRecentLimit: string | null = null
        server.use(
            http.get('http://localhost:8787/summary/monthly*', ({ request }) => {
                const searchParams = new URL(request.url).searchParams
                requestedMonth = searchParams.get('month')
                requestedRecentLimit = searchParams.get('recentLimit')
                return HttpResponse.json({
                    data: {
                        month: requestedMonth,
                        period: {
                            startDate: '2026-11-01T00:00:00.000Z',
                            endDate: '2026-12-01T00:00:00.000Z',
                        },
                        totals: {
                            incomeTotal: 0,
                            expenseTotal: 0,
                            adjustmentTotal: 0,
                            transferTotal: 0,
                            netTotal: 0,
                            transactionCount: 0,
                        },
                        topExpenseCategories: [],
                        topIncomeCategories: [],
                        accountBreakdown: [],
                        recentTransactions: [],
                    },
                })
            }),
        )

        render(
            <>
                <DashboardPage />
                <MonthLocationProbe />
            </>,
            { initialEntries: ['/dashboard?month=2026-05&campaign=summer'] },
        )

        expect(
            await screen.findByRole('heading', { name: /no activity this month/i }),
        ).toBeInTheDocument()
        await waitFor(() => {
            expect(requestedMonth).toBe('2026-11')
            expect(requestedRecentLimit).toBe('5')
        })
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/dashboard?campaign=summer')
    })

    it('refreshes the summary for the new current month after focus', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 9, 31, 23, 59, 59))
        const requestedMonths: string[] = []
        server.use(
            http.get('http://localhost:8787/summary/monthly*', ({ request }) => {
                const month = new URL(request.url).searchParams.get('month') ?? ''
                requestedMonths.push(month)
                return HttpResponse.json({
                    data: {
                        month,
                        period: {
                            startDate: `${month}-01T00:00:00.000Z`,
                            endDate: `${month}-30T00:00:00.000Z`,
                        },
                        totals: {
                            incomeTotal: 0,
                            expenseTotal: 0,
                            adjustmentTotal: 0,
                            transferTotal: 0,
                            netTotal: 0,
                            transactionCount: 0,
                        },
                        topExpenseCategories: [],
                        topIncomeCategories: [],
                        accountBreakdown: [],
                        recentTransactions: [],
                    },
                })
            }),
        )

        render(<DashboardPage />)
        await waitFor(() => expect(requestedMonths).toContain('2026-10'))

        vi.setSystemTime(new Date(2026, 10, 1, 0, 0, 5))
        window.dispatchEvent(new Event('focus'))

        await waitFor(() => expect(requestedMonths).toContain('2026-11'))
    })

    it('loads the complete transaction before opening its dashboard edit form', async () => {
        const user = userEvent.setup()
        let releaseDetail: (() => void) | undefined
        let requestCount = 0
        const detailWait = new Promise<void>((resolve) => {
            releaseDetail = resolve
        })
        server.use(
            http.get('http://localhost:8787/transactions/tx1', async () => {
                requestCount += 1
                await detailWait
                return HttpResponse.json({
                    data: createTransaction({
                        id: 'tx1',
                        merchant: 'Complete transaction detail',
                        note: 'Full note',
                    }),
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: /Grocery Store/ }))

        expect(await screen.findByText('Loading transaction details')).toBeInTheDocument()
        expect(screen.queryByLabelText('Merchant (optional)')).not.toBeInTheDocument()
        expect(requestCount).toBe(1)

        releaseDetail?.()
        expect(await screen.findByLabelText('Merchant (optional)')).toHaveValue(
            'Complete transaction detail',
        )
        expect(screen.getByLabelText('Note (optional)')).toHaveValue('Full note')
    })

    it('provides a retry path when dashboard transaction details fail to load', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/tx1', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Transaction details unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({
                    data: createTransaction({ id: 'tx1', merchant: 'Loaded after retry' }),
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: /Grocery Store/ }))

        expect(await screen.findByText('Transaction details unavailable')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await screen.findByLabelText('Merchant (optional)')).toHaveValue(
            'Loaded after retry',
        )
        expect(requestCount).toBe(2)
    })
})
