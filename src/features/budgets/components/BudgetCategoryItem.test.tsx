import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { createBudget } from '@/test/fixtures/domain'
import { formatCurrency } from '@/lib/format-currency'
import { BudgetCategoryItem } from './BudgetCategoryItem'

const renderItem = (
    budget: ReturnType<typeof createBudget>,
    view: 'plan' | 'remaining',
    onEdit: () => void,
) =>
    render(
        <main>
            <ul>
                <BudgetCategoryItem budget={budget} view={view} onEdit={onEdit} />
            </ul>
        </main>,
    )

describe('BudgetCategoryItem', () => {
    it('shows the planned amount and opens editing from the entire row', async () => {
        const user = userEvent.setup()
        const budget = createBudget()
        const onEdit = vi.fn()
        renderItem(budget, 'plan', onEdit)

        const row = screen.getByRole('button', { name: /Groceries/ })
        expect(row).toHaveTextContent(formatCurrency(budget.amount).replace(/\u00a0/g, ' '))
        expect(row).toHaveTextContent('Planned')
        expect(row.querySelector('.size-9')).toHaveClass('rounded-full')
        await user.click(row)

        expect(onEdit).toHaveBeenCalledWith(budget)
    })

    it('preserves spending and remaining details in the Remaining view', () => {
        const budget = createBudget({
            spent: 600,
            remaining: -100,
            progress: 120,
            isOverBudget: true,
        })
        renderItem(budget, 'remaining', vi.fn())

        const row = screen.getByRole('button', { name: /Groceries/ })
        expect(row).toHaveTextContent(
            `Spent ${formatCurrency(600).replace(/\u00a0/g, ' ')} of ${formatCurrency(500).replace(/\u00a0/g, ' ')}`,
        )
        expect(row).toHaveTextContent(formatCurrency(-100).replace(/\u00a0/g, ' '))
        expect(row).toHaveTextContent('4 transactions')
        expect(
            screen.getByRole('progressbar', { name: 'Budget usage for Groceries' }),
        ).toHaveAttribute('aria-valuetext', '120% used. The progress bar is capped at 100%.')
    })

    it('describes zero-limit overspending accessibly and handles large amounts', () => {
        const budget = createBudget({
            amount: 0,
            spent: 25,
            remaining: -25,
            progress: 100,
            isOverBudget: true,
            category: {
                ...createBudget().category,
                name: 'A very long category name for a large balance',
            },
        })
        renderItem(budget, 'remaining', vi.fn())

        expect(
            screen.getByRole('button', { name: /A very long category name/ }).textContent,
        ).toContain('-25,00')
        expect(
            screen.getByRole('progressbar', {
                name: 'Budget usage for A very long category name for a large balance',
            }),
        ).toHaveAttribute(
            'aria-valuetext',
            `Over budget by ${formatCurrency(25)}. Percentage unavailable because the budget limit is zero.`,
        )
    })

    it('keeps long category names wrap-safe and accessible', async () => {
        const budget = createBudget({
            category: {
                ...createBudget().category,
                name: 'A very long category name that should wrap without overflowing',
            },
        })
        renderItem(budget, 'plan', vi.fn())

        expect(
            screen.getByRole('button', {
                name: /A very long category name that should wrap without overflowing/,
            }),
        ).toBeInTheDocument()
        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
