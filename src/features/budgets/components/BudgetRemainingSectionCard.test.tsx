import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, within } from '@/test/utils/render'
import { createBudget } from '@/test/fixtures/domain'
import { formatCurrency } from '@/lib/format-currency'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'

describe('BudgetRemainingSectionCard', () => {
    it('shows section remaining, over-budget counts, and selects category indicators', async () => {
        const user = userEvent.setup()
        const budgets = [
            createBudget({
                id: 'budget-groceries',
                amount: 100,
                spent: 125,
                remaining: -25,
                progress: 125,
                isOverBudget: true,
            }),
            createBudget({
                id: 'budget-dining',
                amount: 80,
                spent: 20,
                remaining: 60,
                progress: 25,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'category-dining',
                    name: 'Dining',
                },
            }),
        ]
        const section = groupBudgetsBySection(budgets)[0]
        const onSelectBudget = vi.fn()
        render(
            <BudgetRemainingSectionCard
                section={section}
                onSelectBudget={onSelectBudget}
                onAddCategory={vi.fn()}
            />,
        )

        const card = screen.getByRole('region', { name: 'Food' })
        expect(within(card).getByText('Section remaining').parentElement).toHaveTextContent(
            formatCurrency(35).replace(/\u00a0/g, ' '),
        )
        expect(within(card).getByText('1 category over budget')).toBeInTheDocument()

        await user.click(within(card).getByRole('button', { name: /Groceries/ }))
        expect(onSelectBudget).toHaveBeenCalledWith(budgets[0])
    })

    it('keeps empty active sections actionable and archived sections read-only', async () => {
        const user = userEvent.setup()
        const onAddCategory = vi.fn()
        const emptySection = groupBudgetsBySection(
            [],
            [{ id: 'section-empty', name: 'Household', color: 'info', isArchived: false }],
        )[0]
        const { rerender } = render(
            <BudgetRemainingSectionCard
                section={emptySection}
                onSelectBudget={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        expect(screen.getByText('No budgets in this section yet.')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Add category to Household budget' }))
        expect(onAddCategory).toHaveBeenCalledWith('section-empty')

        const archivedBudget = createBudget({
            category: {
                ...createBudget().category,
                sectionId: 'section-archived',
                section: { id: 'section-archived', name: 'Archived', color: 'warning' },
            },
        })
        const archivedSection = groupBudgetsBySection(
            [archivedBudget],
            [{ id: 'section-archived', name: 'Archived', color: 'warning', isArchived: true }],
        )[0]
        rerender(
            <BudgetRemainingSectionCard
                section={archivedSection}
                onSelectBudget={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: 'Add category to Archived budget' }),
        ).not.toBeInTheDocument()
    })
})
