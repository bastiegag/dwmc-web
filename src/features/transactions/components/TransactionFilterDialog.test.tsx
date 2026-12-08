import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import TransactionFilterDialog from './TransactionFilterDialog'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

const renderDialog = ({
    month = '2026-11',
    filters = { search: '' },
    onApply = vi.fn(),
    onOpenChange = vi.fn(),
}: {
    month?: string
    filters?: TransactionFilterValues
    onApply?: (month: string, filters: TransactionFilterValues) => void
    onOpenChange?: (open: boolean) => void
} = {}) =>
    render(
        <TransactionFilterDialog
            open
            month={month}
            filters={filters}
            accounts={[]}
            sections={[]}
            onOpenChange={onOpenChange}
            onApply={onApply}
        />,
    )

describe('TransactionFilterDialog', () => {
    it('opens on the Month tab and switches to Filters', async () => {
        const user = userEvent.setup()
        renderDialog()

        expect(screen.getByRole('dialog', { name: 'Month & Filters' })).toBeInTheDocument()
        expect(screen.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'true')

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

    it('keeps month and filter changes as drafts until Apply', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({ onApply })

        await user.click(screen.getByRole('button', { name: 'Next month' }))
        expect(screen.getByText('December 2026')).toBeInTheDocument()

        await user.click(screen.getByRole('tab', { name: 'Filters' }))
        await user.click(screen.getByRole('combobox', { name: 'Type' }))
        await user.click(await screen.findByRole('option', { name: 'Income' }))
        await user.type(screen.getByLabelText('Search'), 'coffee')

        expect(onApply).not.toHaveBeenCalled()
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(onApply).toHaveBeenCalledWith('2026-12', { search: 'coffee', type: 'INCOME' })
    })

    it('supports direct month and year selection', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({ onApply })

        await user.click(screen.getByRole('combobox', { name: 'Month' }))
        await user.click(await screen.findByRole('option', { name: 'December' }))
        await user.clear(screen.getByLabelText('Year'))
        await user.type(screen.getByLabelText('Year'), '2027')
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(onApply).toHaveBeenCalledWith('2027-12', { search: '' })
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
