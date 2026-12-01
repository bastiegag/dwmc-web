import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import TransactionFilterDialog from './TransactionFilterDialog'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import type { Period } from '@/shared/period'

const renderDialog = ({
    period = { mode: 'monthly', month: '2026-11' },
    filters = { search: '' },
    onApply = vi.fn(),
    onOpenChange = vi.fn(),
}: {
    period?: Period
    filters?: TransactionFilterValues
    onApply?: (period: Period, filters: TransactionFilterValues) => void
    onOpenChange?: (open: boolean) => void
} = {}) =>
    render(
        <TransactionFilterDialog
            open
            period={period}
            filters={filters}
            accounts={[]}
            sections={[]}
            onOpenChange={onOpenChange}
            onApply={onApply}
        />,
    )

describe('TransactionFilterDialog', () => {
    it('opens on the Period tab and switches to Filters', async () => {
        const user = userEvent.setup()
        renderDialog()

        expect(screen.getByRole('dialog', { name: 'Period & Filters' })).toBeInTheDocument()
        expect(screen.getByRole('tab', { name: 'Period' })).toHaveAttribute('aria-selected', 'true')

        await user.click(screen.getByRole('tab', { name: 'Filters' }))

        expect(screen.getByRole('tab', { name: 'Filters' })).toHaveAttribute(
            'aria-selected',
            'true',
        )
    })

    it('initializes draft fields from the applied filters', async () => {
        const user = userEvent.setup()
        renderDialog({
            filters: { search: 'market', type: 'EXPENSE', accountId: 'account-1' },
        })

        await user.click(screen.getByRole('tab', { name: 'Filters' }))

        expect(screen.getByLabelText('Search')).toHaveValue('market')
        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Expense')
    })

    it('keeps period and filter changes as drafts until Apply', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({ onApply })

        await user.click(screen.getByRole('button', { name: 'Weekly' }))
        expect(screen.getByText('Oct 26 – Nov 1, 2026')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Next week' }))
        expect(screen.getByText('Nov 2 – Nov 8, 2026')).toBeInTheDocument()

        await user.click(screen.getByRole('tab', { name: 'Filters' }))
        await user.click(screen.getByRole('combobox', { name: 'Type' }))
        await user.click(await screen.findByRole('option', { name: 'Income' }))
        await user.type(screen.getByLabelText('Search'), 'coffee')

        expect(onApply).not.toHaveBeenCalled()
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(onApply).toHaveBeenCalledWith(
            { mode: 'weekly', anchorDate: '2026-11-02' },
            { search: 'coffee', type: 'INCOME' },
        )
    })

    it('supports direct month/year selection and yearly navigation', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({ onApply })

        await user.click(screen.getByRole('button', { name: 'Yearly' }))
        expect(screen.getByLabelText('Year')).toHaveValue('2026')
        await user.click(screen.getByRole('button', { name: 'Next year' }))
        expect(screen.getByLabelText('Year')).toHaveValue('2027')

        await user.click(screen.getByRole('button', { name: 'Monthly' }))
        await user.click(screen.getByRole('combobox', { name: 'Month' }))
        await user.click(await screen.findByRole('option', { name: 'December' }))
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(onApply).toHaveBeenCalledWith({ mode: 'monthly', month: '2027-12' }, { search: '' })
    })

    it('validates custom date ranges and keeps the dialog open when invalid', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({
            period: {
                mode: 'custom',
                startDate: '2026-11-23',
                endDate: '2026-11-22',
            },
            onApply,
        })

        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'End date must be on or after start date.',
        )
        expect(onApply).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Period & Filters' })).toBeInTheDocument()
    })

    it('resets only draft filters and calls close on Cancel', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        const onOpenChange = vi.fn()
        renderDialog({
            filters: { search: 'market', type: 'EXPENSE' },
            onApply,
            onOpenChange,
        })

        await user.click(screen.getByRole('tab', { name: 'Filters' }))
        await user.click(screen.getByRole('button', { name: 'Reset' }))

        expect(screen.getByLabelText('Search')).toHaveValue('')
        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('All')
        expect(onApply).not.toHaveBeenCalled()

        await user.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })
})
