import { describe, expect, it, vi } from 'vitest'
import type { ComponentProps } from 'react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { render, screen, within } from '@/test/utils/render'
import type { AccountBalanceAdjustmentHistoryResponse } from '@/features/accounts/types/account.types'
import { AccountBalanceAdjustmentHistoryDialog } from './AccountBalanceAdjustmentHistoryDialog'

const history: AccountBalanceAdjustmentHistoryResponse = {
    data: [
        {
            id: 'adjustment-1',
            accountId: 'account-1',
            amount: -20,
            previousBalance: 1250,
            resultingBalance: 1230,
            note: 'Reconciled against the bank statement.',
            createdAt: '2026-12-01T10:30:00.000Z',
        },
    ],
    meta: { page: 1, pageSize: 1, total: 2, totalPages: 2 },
}

const renderHistory = (
    overrides: Partial<ComponentProps<typeof AccountBalanceAdjustmentHistoryDialog>> = {},
) =>
    render(
        <AccountBalanceAdjustmentHistoryDialog
            open
            accountName="Checking"
            history={history}
            page={1}
            onOpenChange={vi.fn()}
            onPageChange={vi.fn()}
            onRetry={vi.fn()}
            {...overrides}
        />,
    )

describe('AccountBalanceAdjustmentHistoryDialog', () => {
    it('shows read-only adjustment details and supports pagination', async () => {
        const user = userEvent.setup()
        const onPageChange = vi.fn()
        renderHistory({ onPageChange })

        const dialog = screen.getByRole('dialog', { name: 'Balance adjustment history' })
        const list = within(dialog).getByRole('list')
        expect(list).toHaveClass('divide-y', 'divide-border/60')
        expect(within(list).getByRole('listitem').className).not.toMatch(/rounded|border/)
        const negativeAmount = within(list).getByText(/20,00/)
        expect(negativeAmount.textContent).toMatch(/^-/)
        expect(within(dialog).getByText(/1.250,00/)).toBeInTheDocument()
        expect(within(dialog).getByText(/1.230,00/)).toBeInTheDocument()
        expect(
            within(dialog).getByText('Reconciled against the bank statement.'),
        ).toBeInTheDocument()
        expect(within(dialog).getByRole('time')).toHaveAttribute(
            'datetime',
            '2026-12-01T10:30:00.000Z',
        )
        expect(within(dialog).queryByRole('button', { name: /edit|delete|archive/i })).toBeNull()
        await user.click(within(dialog).getByRole('button', { name: 'Next page' }))
        expect(onPageChange).toHaveBeenCalledWith(2)
    })

    it('shows an explicit plus sign for positive corrections', () => {
        renderHistory({
            history: {
                ...history,
                data: [
                    {
                        ...history.data[0],
                        amount: 20,
                        previousBalance: 1230,
                        resultingBalance: 1250,
                    },
                ],
            },
        })

        const positiveAmount = screen.getByText(/20,00/)
        expect(positiveAmount.textContent).toMatch(/^\+/)
    })

    it('shows loading, empty, and retryable error states', async () => {
        const { rerender } = renderHistory({ history: undefined, isLoading: true })
        expect(screen.getByRole('status')).toHaveTextContent(/loading balance adjustment history/i)

        rerender(
            <AccountBalanceAdjustmentHistoryDialog
                open
                accountName="Checking"
                history={{ data: [], meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 } }}
                page={1}
                onOpenChange={vi.fn()}
                onPageChange={vi.fn()}
                onRetry={vi.fn()}
            />,
        )
        expect(screen.getByText('No balance adjustments yet.')).toBeInTheDocument()

        const onRetry = vi.fn()
        rerender(
            <AccountBalanceAdjustmentHistoryDialog
                open
                accountName="Checking"
                page={1}
                isError
                errorMessage="History unavailable"
                onOpenChange={vi.fn()}
                onPageChange={vi.fn()}
                onRetry={onRetry}
            />,
        )
        expect(screen.getByText('History unavailable')).toBeInTheDocument()
        await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('has no accessibility violations in the populated history view', async () => {
        renderHistory()

        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
