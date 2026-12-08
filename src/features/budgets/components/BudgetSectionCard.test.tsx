import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { createBudget, createBudgetSection } from '@/test/fixtures/domain'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetSectionCard } from './BudgetSectionCard'

describe('BudgetSectionCard', () => {
    it('renders one flat section card with category rows and the total planned amount', () => {
        const budgets = [
            createBudget({
                amount: 0.1,
                spent: 0,
                remaining: 0.1,
                progress: 0,
                budgetSection: {
                    id: 'budget-section-1',
                    name: 'Food',
                    month: '2026-06',
                },
            }),
            createBudget({
                id: 'budget-2',
                budgetSectionId: 'budget-section-1',
                budgetSection: {
                    id: 'budget-section-1',
                    name: 'Food',
                    month: '2026-06',
                },
                amount: 0.2,
                spent: 0,
                remaining: 0.2,
                progress: 0,
                category: {
                    ...createBudget().category,
                    id: 'category-2',
                    name: 'Dining',
                },
            }),
        ]
        const section = groupBudgetsBySection(budgets)[0]
        render(
            <BudgetSectionCard
                section={section}
                view="plan"
                onEdit={vi.fn()}
                onAddCategory={vi.fn()}
            />,
        )

        expect(screen.getByRole('heading', { name: 'Food' })).toBeInTheDocument()
        expect(screen.getByText('Total planned').parentElement).toHaveTextContent('0,30')
        expect(screen.getByRole('list', { name: 'Food budget categories' })).toBeInTheDocument()
        expect(screen.getAllByRole('button', { name: /Groceries|Dining/ })).toHaveLength(2)
        const card = screen.getByRole('region', { name: 'Food' })
        expect(card.querySelector('header span.rounded-full')).not.toBeInTheDocument()
        expect(card.querySelectorAll('.rounded-xl')).toHaveLength(0)
    })

    it('offers add budget for an empty active section and preserves archived budget records', async () => {
        const user = userEvent.setup()
        const activeSection = createBudgetSection({
            id: 'section-empty',
            name: 'Empty section',
        })
        const emptyGroup = groupBudgetsBySection([], [activeSection])[0]
        const onAddCategory = vi.fn()
        const { rerender } = render(
            <BudgetSectionCard
                section={emptyGroup}
                view="plan"
                onEdit={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        await user.click(
            screen.getByRole('button', { name: 'Add category to Empty section budget' }),
        )
        expect(onAddCategory).toHaveBeenCalledWith(activeSection.id)
        expect(screen.getByText('No budgets in this section yet.')).toBeInTheDocument()

        const archivedBudget = createBudget({
            budgetSectionId: 'section-archived',
            budgetSection: {
                id: 'section-archived',
                name: 'Archived section',
                month: '2026-06',
            },
            category: {
                ...createBudget().category,
                section: {
                    id: 'archived-category-section',
                    name: 'Archived category section',
                    color: 'warning',
                },
            },
        })
        rerender(
            <BudgetSectionCard
                section={groupBudgetsBySection([archivedBudget])[0]}
                view="plan"
                onEdit={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        expect(screen.getByRole('heading', { name: /Archived section/ })).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: /Add category to Archived section/ }),
        ).toBeEnabled()
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
    })
})
