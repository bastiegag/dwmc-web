import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { createBudget, createSection } from '@/test/fixtures/domain'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetSectionCard } from './BudgetSectionCard'

const budgets = [
    createBudget({
        id: 'budget-groceries',
        amount: 650,
        spent: 420,
        remaining: 230,
        progress: 64.6,
        isOverBudget: false,
    }),
    createBudget({
        id: 'budget-transportation',
        amount: 250,
        spent: 275,
        remaining: -25,
        progress: 110,
        isOverBudget: true,
        category: {
            ...createBudget().category,
            id: 'category-transportation',
            name: 'Transportation',
        },
    }),
]
const section = groupBudgetsBySection(budgets)[0]
const emptySection = groupBudgetsBySection(
    [],
    [createSection({ id: 'section-empty', name: 'Household', color: 'info' })],
)[0]
const archivedSection = groupBudgetsBySection(
    [
        createBudget({
            category: {
                ...createBudget().category,
                sectionId: 'section-archived',
                section: { id: 'section-archived', name: 'Archived', color: 'warning' },
            },
        }),
    ],
    [createSection({ id: 'section-archived', name: 'Archived', isArchived: true })],
)[0]

const meta = {
    title: 'Design System/Product/Budgets/Budget Section Card',
    component: BudgetSectionCard,
    tags: ['autodocs'],
    args: { view: 'plan', onEdit: fn(), onAddCategory: fn() },
} satisfies Meta<typeof BudgetSectionCard>

export default meta
type Story = StoryObj<typeof meta>

export const PopulatedSection: Story = { args: { section } }

export const RemainingView: Story = { args: { section, view: 'remaining' } }

export const EmptySection: Story = {
    args: { section: emptySection },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const ArchivedSectionWithBudget: Story = { args: { section: archivedSection } }

export const LongSectionAndCategoryNames: Story = {
    args: {
        section: groupBudgetsBySection([
            createBudget({
                category: {
                    ...createBudget().category,
                    name: 'A long category name that still fits comfortably in the section card',
                    section: {
                        id: 'section-long',
                        name: 'Household and everyday essential spending',
                        color: 'secondary',
                    },
                },
            }),
        ])[0],
    },
    parameters: { viewport: { defaultViewport: 'largeMobile' } },
}
