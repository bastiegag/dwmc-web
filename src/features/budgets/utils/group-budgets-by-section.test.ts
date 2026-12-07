import { describe, expect, it } from 'vitest'
import { createBudget, createSection } from '@/test/fixtures/domain'
import { groupBudgetsBySection } from './group-budgets-by-section'

describe('groupBudgetsBySection', () => {
    it('groups by the nested section id and orders sections and categories deterministically', () => {
        const groceries = createBudget({
            id: 'budget-groceries',
            category: {
                ...createBudget().category,
                id: 'category-groceries',
                name: 'Groceries',
                sectionId: 'stale-section-id',
                section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
            },
        })
        const dining = createBudget({
            id: 'budget-dining',
            category: {
                ...groceries.category,
                id: 'category-dining',
                name: 'Dining',
            },
        })
        const wants = createBudget({
            id: 'budget-wants',
            category: {
                ...groceries.category,
                id: 'category-wants',
                section: { id: 'section-wants', name: 'Wants', color: 'warning' },
            },
        })

        const groups = groupBudgetsBySection([groceries, wants, dining])

        expect(groups.map(({ sectionId }) => sectionId)).toEqual(['section-needs', 'section-wants'])
        expect(groups[0].budgets.map(({ category }) => category.name)).toEqual([
            'Dining',
            'Groceries',
        ])
    })

    it('sums planned, spent, and remaining amounts at cent precision', () => {
        const groups = groupBudgetsBySection([
            createBudget({ amount: 0.1, spent: 0.05, remaining: 0.05 }),
            createBudget({
                id: 'budget-2',
                amount: 0.2,
                spent: 0.1,
                remaining: 0.1,
            }),
        ])

        expect(groups[0]).toMatchObject({
            totalPlanned: 0.3,
            totalSpent: 0.15,
            totalRemaining: 0.15,
        })
    })

    it('includes active empty sections and keeps existing budgets for archived sections', () => {
        const activeSection = createSection({ id: 'section-empty', name: 'Empty' })
        const archivedSection = createSection({
            id: 'section-archived',
            name: 'Archived',
            isArchived: true,
        })
        const archivedBudget = createBudget({
            category: {
                ...createBudget().category,
                sectionId: archivedSection.id,
                section: {
                    id: archivedSection.id,
                    name: archivedSection.name,
                    color: archivedSection.color,
                },
            },
        })

        const groups = groupBudgetsBySection([archivedBudget], [activeSection, archivedSection])

        expect(groups.map(({ sectionId }) => sectionId)).toEqual([
            'section-archived',
            'section-empty',
        ])
        expect(groups[0]).toMatchObject({ isArchived: true, budgets: [archivedBudget] })
        expect(groups[1]).toMatchObject({ isArchived: false, budgets: [] })
    })
})
