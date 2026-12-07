import { describe, it, beforeEach, expect, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { useQueryClient } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { PrimaryActionButton } from '@/shared/primary-action'
import { useSelectedMonth } from '@/shared/month'
import { PeriodNavigator } from '@/shared/period'
import {
    fireEvent,
    screen,
    waitFor,
    waitForElementToBeRemoved,
    within,
} from '@testing-library/react'
import { MonthLocationProbe, render } from '@/test/utils/render'
import { BudgetsPage } from '@/features/budgets/pages/BudgetsPage'
import { server } from '@/test/mocks/server'
import { createBudget, createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { formatCurrency } from '@/lib/format-currency'
import { budgetQueryKeys } from '@/features/budgets/hooks/use-budgets'
import { formatMonthLabel } from '@/shared/month'

const MonthlyPeriodNavigator = () => {
    const { label, goToPreviousMonth, goToNextMonth } = useSelectedMonth()
    return <PeriodNavigator label={label} onPrevious={goToPreviousMonth} onNext={goToNextMonth} />
}

const SetSelectedMonth = ({ month }: { month: string }) => {
    const { setMonth } = useSelectedMonth()
    return (
        <button type="button" data-testid="set-selected-month" onClick={() => setMonth(month)}>
            Set selected month
        </button>
    )
}

const RefreshBudgets = () => {
    const queryClient = useQueryClient()

    return (
        <button
            type="button"
            onClick={() =>
                void queryClient.invalidateQueries({ queryKey: budgetQueryKeys.lists() })
            }
        >
            Refresh budgets
        </button>
    )
}

describe('BudgetsPage', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('renders heading and loading state', () => {
        render(<BudgetsPage />)
        expect(screen.getByRole('heading', { name: /budgets/i, level: 1 })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent(/loading budgets/i)
    })

    it('shows budgets when data is present', async () => {
        render(<BudgetsPage />, { initialEntries: ['/budgets?month=2026-08'] })

        await waitForElementToBeRemoved(() => screen.queryByText(/loading budgets/i))

        expect(screen.getByText(/groceries/i)).toBeInTheDocument()
        expect(screen.getAllByText(/total planned/i)[0]).toBeInTheDocument()
    })

    it('keeps budget management in Plan and shows a read-only empty state in Remaining', async () => {
        const user = userEvent.setup()
        const emptySection = createSectionWithCategories([], {
            id: 'section-household',
            name: 'Household',
        })
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.get('http://localhost:8787/sections*', () =>
                HttpResponse.json({ data: [emptySection] }),
            ),
        )

        render(
            <>
                <BudgetsPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/loading budgets/i))
        const budgetPage = screen.getByRole('region', { name: 'Budgets' })
        expect(within(budgetPage).getByRole('button', { name: 'Add budget' })).toBeInTheDocument()
        expect(screen.getByTestId('primary-action-button')).toBeInTheDocument()
        expect(
            within(screen.getByRole('region', { name: 'Household' })).getByRole('button', {
                name: 'Add category to Household budget',
            }),
        ).toBeInTheDocument()

        await user.click(screen.getByRole('tab', { name: 'Remaining' }))
        expect(within(budgetPage).queryByRole('button', { name: 'Add budget' })).toBeNull()
        expect(screen.queryByTestId('primary-action-button')).toBeNull()
        expect(screen.queryByRole('region', { name: 'Household' })).toBeNull()
        expect(await screen.findByText('No budgets to show')).toBeInTheDocument()
        expect(
            screen.getByText(
                /There are no budgets for .*\. The Remaining view shows progress for the selected month\./,
            ),
        ).toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: 'Add category to Household budget' }),
        ).toBeNull()

        await user.click(screen.getByRole('tab', { name: 'Plan' }))
        expect(
            within(screen.getByRole('region', { name: 'Household' })).getByRole('button', {
                name: 'Add category to Household budget',
            }),
        ).toBeInTheDocument()
        expect(await screen.findByTestId('primary-action-button')).toBeInTheDocument()
        expect(within(budgetPage).getByRole('button', { name: 'Add budget' })).toBeInTheDocument()
    })

    it('shows the initial error and retries the budget request', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Budgets unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: [] })
            }),
        )

        render(<BudgetsPage />)

        expect(await screen.findByText('Budgets unavailable')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load budgets')
        expect(screen.queryByText('Total planned')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))

        expect(await screen.findByText('No budgets in this section yet.')).toBeInTheDocument()
        expect(requestCount).toBe(2)
    })

    it('preserves cached budgets during background errors and disables retry while refetching', async () => {
        const user = userEvent.setup()
        let finishRetry: (() => void) | undefined
        const retryGate = new Promise<void>((resolve) => {
            finishRetry = resolve
        })
        let requestCount = 0
        const cachedBudget = createBudget({
            amount: 100,
            spent: 25,
            remaining: 75,
            progress: 25,
            isOverBudget: false,
        })
        server.use(
            http.get('http://localhost:8787/budgets*', async () => {
                requestCount += 1
                if (requestCount === 2) {
                    return HttpResponse.json(
                        { error: { message: 'Budgets refresh failed' } },
                        { status: 500 },
                    )
                }
                if (requestCount === 3) await retryGate
                return HttpResponse.json({ data: [cachedBudget] })
            }),
        )

        render(
            <>
                <BudgetsPage />
                <RefreshBudgets />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        expect(await screen.findByRole('button', { name: /Groceries/ })).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Refresh budgets' }))

        expect(await screen.findByText('Budgets refresh failed')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('Budget list refresh failed')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
        expect(screen.getAllByText('Total planned')[0].parentElement).toHaveTextContent(
            formatCurrency(100).replace(/\u00a0/g, ' '),
        )

        const retryButton = screen.getByRole('button', { name: 'Retry' })
        await user.click(retryButton)
        await waitFor(() => expect(requestCount).toBe(3))
        await waitFor(() => expect(retryButton).toBeDisabled())
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()

        finishRetry?.()
        await waitFor(() => {
            expect(screen.queryByText('Budget list refresh failed')).not.toBeInTheDocument()
        })
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
    })

    it('requests the selected month and hides the previous month while the next month loads', async () => {
        const user = userEvent.setup()
        const requests: string[] = []
        let finishJuly: (() => void) | undefined
        const julyGate = new Promise<void>((resolve) => {
            finishJuly = resolve
        })
        server.use(
            http.get('http://localhost:8787/budgets*', async ({ request }) => {
                const month = new URL(request.url).searchParams.get('month') ?? ''
                requests.push(month)
                if (month === '2026-07') await julyGate

                const budget = createBudget({
                    month,
                    amount: month === '2026-06' ? 100 : 200,
                    spent: 0,
                    remaining: month === '2026-06' ? 100 : 200,
                    progress: 0,
                    isOverBudget: false,
                })
                return HttpResponse.json({ data: [budget] })
            }),
        )

        render(
            <>
                <MonthlyPeriodNavigator />
                <BudgetsPage />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/Loading budgets/i))
        expect(requests).toContain('2026-06')
        expect(screen.getAllByText('Total planned')[0].parentElement).toHaveTextContent(
            formatCurrency(100).replace(/\u00a0/g, ' '),
        )

        await user.click(screen.getByRole('button', { name: 'Go to next period' }))
        await waitFor(() => expect(requests).toContain('2026-07'))
        expect(screen.getByText(/Loading budgets/i)).toBeInTheDocument()
        expect(screen.queryByText('Total planned')).not.toBeInTheDocument()

        finishJuly?.()
        await waitFor(() => {
            expect(screen.getAllByText('Total planned')[0].parentElement).toHaveTextContent(
                formatCurrency(200).replace(/\u00a0/g, ' '),
            )
        })
    })

    it('keeps entered values after a failed create and closes after a successful retry', async () => {
        const user = userEvent.setup()
        const payloads: Array<Record<string, unknown>> = []
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                requestCount += 1
                payloads.push((await request.json()) as Record<string, unknown>)
                if (requestCount === 1) {
                    return HttpResponse.json(
                        {
                            error: {
                                message: 'A budget already exists for this category and month.',
                            },
                        },
                        { status: 409 },
                    )
                }
                return HttpResponse.json(
                    {
                        data: createBudget({
                            month: '2026-06',
                            amount: 125.25,
                            spent: 0,
                            remaining: 125.25,
                            progress: 0,
                            isOverBudget: false,
                        }),
                    },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <BudgetsPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await user.click(screen.getByTestId('primary-action-button'))
        const category = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(category).toBeEnabled())
        await user.click(category)
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '125.25')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'A budget already exists for this category and month.',
        )
        expect(screen.getByRole('dialog', { name: 'New Budget' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
        expect(amount.value).toContain('125,25')

        await user.click(screen.getByRole('button', { name: 'Create budget' }))
        await waitFor(() => {
            expect(screen.queryByRole('dialog', { name: 'New Budget' })).not.toBeInTheDocument()
        })
        expect(payloads).toEqual([
            { categoryId: 'cat-1', month: '2026-06', amount: 125.25 },
            { categoryId: 'cat-1', month: '2026-06', amount: 125.25 },
        ])
    })

    it('keeps archive failures inside the edit drawer confirmation', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [createBudget()] }),
            ),
            http.delete('http://localhost:8787/budgets/budget-1', () =>
                HttpResponse.json({ error: { message: 'Archive denied' } }, { status: 500 }),
            ),
        )

        render(<BudgetsPage />)

        await user.click(await screen.findByRole('button', { name: /Groceries/ }))
        await user.click(screen.getByRole('button', { name: 'Archive budget' }))
        const dialog = screen.getByRole('alertdialog')
        await user.click(screen.getByRole('button', { name: /^Archive$/ }))

        expect(await within(dialog).findByRole('alert')).toHaveTextContent('Archive denied')
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        expect(screen.queryByText('Archive failed')).not.toBeInTheDocument()
    })

    it('shows cent-precision spending totals in the Remaining view', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/budgets', () =>
                HttpResponse.json({
                    data: [
                        createBudget({
                            amount: 0.1,
                            spent: 0.1,
                            remaining: 0.1,
                        }),
                        createBudget({
                            id: 'budget-2',
                            amount: 0.2,
                            spent: 0.2,
                            remaining: 0.2,
                        }),
                    ],
                }),
            ),
        )

        render(
            <>
                <MonthLocationProbe />
                <BudgetsPage />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/loading budgets/i))

        const expectedTotal = formatCurrency(0.3).replace(/\u00a0/g, ' ')
        expect(screen.getAllByText(/total planned/i)[0].parentElement).toHaveTextContent(
            expectedTotal,
        )
        await user.click(screen.getByRole('tab', { name: 'Remaining' }))
        expect(screen.getByText(/total spent/i).parentElement).toHaveTextContent(expectedTotal)
        expect(screen.getByText(/total remaining/i).parentElement).toHaveTextContent(expectedTotal)
        expect(screen.getByText('100%')).toBeInTheDocument()
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
    })

    it('opens read-only budget details and preserves month filters', async () => {
        const user = userEvent.setup()
        render(
            <>
                <MonthLocationProbe />
                <BudgetsPage />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/loading budgets/i))
        await user.click(screen.getByRole('tab', { name: 'Remaining' }))
        const categoryButton = within(screen.getByRole('region', { name: 'Food' })).getByRole(
            'button',
            { name: /Groceries/ },
        )
        await user.click(categoryButton)

        const detailsDialog = await screen.findByRole('dialog', {
            name: 'Groceries budget details',
        })
        expect(detailsDialog).toHaveTextContent('Food · 2026-06')
        expect(detailsDialog).toHaveTextContent('Planned')
        expect(detailsDialog).toHaveTextContent('Spent')
        expect(detailsDialog).toHaveTextContent('Remaining')
        expect(detailsDialog).toHaveTextContent('Transactions')
        expect(
            within(detailsDialog).queryByRole('button', { name: 'Edit budget' }),
        ).not.toBeInTheDocument()
        expect(
            within(detailsDialog).queryByRole('button', { name: 'View transactions' }),
        ).not.toBeInTheDocument()

        await user.keyboard('{Escape}')
        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Groceries budget details' })).toBeNull(),
        )
        expect(categoryButton).toHaveFocus()
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
    })

    it('limits category choices to the section selected by Add category', async () => {
        const user = userEvent.setup()
        const foodBudget = createBudget()
        const payloads: Array<Record<string, unknown>> = []
        const transportSection = createSectionWithCategories(
            [
                createCategory({
                    id: 'category-transit',
                    name: 'Transit',
                    sectionId: 'section-transport',
                }),
            ],
            { id: 'section-transport', name: 'Transport' },
        )
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [foodBudget] }),
            ),
            http.get('http://localhost:8787/sections*', () =>
                HttpResponse.json({
                    data: [
                        {
                            ...foodBudget.category.section,
                            id: foodBudget.category.section.id,
                            categories: [createCategory({ id: foodBudget.category.id })],
                        },
                        transportSection,
                    ],
                }),
            ),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                payloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json(
                    { data: createBudget({ id: 'budget-transit', month: '2026-06' }) },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <BudgetsPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        const addButton = await screen.findByRole('button', {
            name: 'Add category to Transport budget',
        })
        await user.click(addButton)
        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(categoryField).toBeEnabled())
        await user.click(categoryField)
        await user.click(await screen.findByRole('option', { name: 'Transit' }))
        expect(screen.queryByRole('option', { name: 'Groceries' })).not.toBeInTheDocument()

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '40')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(payloads).toEqual([
                { categoryId: 'category-transit', month: '2026-06', amount: 40 },
            ])
        })
    })

    it('keeps the creation month captured when the global month changes', async () => {
        const user = userEvent.setup()
        const payloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                payloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json(
                    { data: createBudget({ month: '2026-05', amount: 125 }) },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <MonthLocationProbe />
                <SetSelectedMonth month="2026-06" />
                <BudgetsPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-05'] },
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(categoryField).toBeEnabled())

        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )
        fireEvent.click(screen.getByTestId('set-selected-month'))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )

        await user.click(categoryField)
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))
        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '125')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(payloads).toEqual([{ categoryId: 'cat-1', month: '2026-05', amount: 125 }])
        })
    })

    it('preserves the edited budget month and omits it from the patch payload', async () => {
        const user = userEvent.setup()
        const originalBudget = createBudget({
            month: '2026-05',
            amount: 100,
            spent: 0,
            remaining: 100,
            progress: 0,
            isOverBudget: false,
        })
        const patchPayloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', ({ request }) => {
                const month = new URL(request.url).searchParams.get('month')
                return HttpResponse.json({
                    data: month === originalBudget.month ? [originalBudget] : [],
                })
            }),
            http.patch('http://localhost:8787/budgets/budget-1', async ({ request }) => {
                patchPayloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json({
                    data: { ...originalBudget, amount: 200 },
                })
            }),
        )

        render(
            <>
                <MonthLocationProbe />
                <SetSelectedMonth month="2026-06" />
                <BudgetsPage />
            </>,
            { initialEntries: ['/budgets?month=2026-05'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/Loading budgets/i))
        await user.click(screen.getByRole('button', { name: /Groceries/ }))
        const editDialog = await screen.findByRole('dialog', { name: 'Groceries' })
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )

        fireEvent.click(screen.getByTestId('set-selected-month'))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(editDialog).toBeInTheDocument()
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '200')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(patchPayloads).toEqual([{ categoryId: 'cat-1', amount: 200 }])
        })
    })
})
