import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { createBudget } from '@/test/fixtures/domain'
import { formatCurrency } from '@/lib/format-currency'
import { BudgetCategoryDetailsDrawer } from './BudgetCategoryDetailsDrawer'

describe('BudgetCategoryDetailsDrawer', () => {
    it('shows backend budget values and provides edit and transaction actions', async () => {
        const user = userEvent.setup()
        const budget = createBudget({
            amount: 100,
            spent: 125,
            remaining: -25,
            progress: 125,
            isOverBudget: true,
        })
        const onEdit = vi.fn()
        const onViewTransactions = vi.fn()
        render(
            <BudgetCategoryDetailsDrawer
                budget={budget}
                onOpenChange={vi.fn()}
                onEdit={onEdit}
                onViewTransactions={onViewTransactions}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'Groceries budget details' })).toBeInTheDocument()
        expect(screen.getByText('Planned').parentElement).toHaveTextContent(
            formatCurrency(100).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Spent').parentElement).toHaveTextContent(
            formatCurrency(125).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Remaining').parentElement).toHaveTextContent(
            formatCurrency(-25).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByRole('status')).toHaveTextContent(
            `Over budget by ${formatCurrency(25).replace(/\u00a0/g, ' ')}`,
        )

        await user.click(screen.getByRole('button', { name: 'Edit budget' }))
        expect(onEdit).toHaveBeenCalledWith(budget)
        await user.click(screen.getByRole('button', { name: 'View transactions' }))
        expect(onViewTransactions).toHaveBeenCalledWith(budget)
    })

    it('does not present a usage percentage for a zero budget', () => {
        render(
            <BudgetCategoryDetailsDrawer
                budget={createBudget({
                    amount: 0,
                    spent: 0,
                    remaining: 0,
                    progress: 0,
                    isOverBudget: false,
                })}
                onOpenChange={vi.fn()}
                onEdit={vi.fn()}
                onViewTransactions={vi.fn()}
            />,
        )

        expect(screen.getByText('Budget usage').parentElement).toHaveTextContent(
            'Percentage unavailable because no positive budget limit is set.',
        )
    })
})
