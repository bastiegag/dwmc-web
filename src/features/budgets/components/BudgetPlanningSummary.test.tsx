import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { render, screen } from '@/test/utils/render'
import { createBudget } from '@/test/fixtures/domain'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetPlanningSummary } from './BudgetPlanningSummary'

describe('BudgetPlanningSummary', () => {
    it('shows decimal-safe planned totals, category count, section totals, and chart percentages', async () => {
        const sections = groupBudgetsBySection([
            createBudget({
                amount: 0.1,
                spent: 0,
                remaining: 0.1,
                budgetSectionId: 'budget-section-needs',
                budgetSection: {
                    id: 'budget-section-needs',
                    name: 'Needs',
                    month: '2026-06',
                },
                category: {
                    ...createBudget().category,
                    id: 'category-1',
                    section: { id: 'section-a', name: 'Needs', color: 'secondary' },
                },
            }),
            createBudget({
                id: 'budget-2',
                amount: 0.2,
                spent: 0,
                remaining: 0.2,
                budgetSectionId: 'budget-section-wants',
                budgetSection: {
                    id: 'budget-section-wants',
                    name: 'Wants',
                    month: '2026-06',
                },
                category: {
                    ...createBudget().category,
                    id: 'category-2',
                    section: { id: 'section-b', name: 'Wants', color: 'warning' },
                },
            }),
        ])
        render(
            <main>
                <BudgetPlanningSummary sections={sections} />
            </main>,
        )

        expect(screen.getByText('2 categories budgeted')).toBeInTheDocument()
        expect(screen.getByText('Total planned').parentElement).toHaveTextContent('0,30')
        expect(screen.getByRole('list', { name: 'Planned spending by section' })).toHaveTextContent(
            'Needs',
        )
        expect(screen.getByRole('list', { name: 'Planned spending by section' })).toHaveTextContent(
            'Wants',
        )
        expect(screen.getByText('33.3%')).toBeInTheDocument()
        expect(screen.getByText('66.7%')).toBeInTheDocument()
        expect((await axe(document.body)).violations).toHaveLength(0)
    })

    it('avoids misleading percentages when the total planned amount is zero', () => {
        const sections = groupBudgetsBySection([
            createBudget({ amount: 0, spent: 0, remaining: 0 }),
        ])
        render(
            <main>
                <BudgetPlanningSummary sections={sections} />
            </main>,
        )

        expect(screen.getByRole('img')).toHaveAccessibleName(
            'No planned spending to distribute by section.',
        )
        expect(screen.getByText('—')).toBeInTheDocument()
        expect(screen.queryByText('0.0%')).not.toBeInTheDocument()
    })
})
