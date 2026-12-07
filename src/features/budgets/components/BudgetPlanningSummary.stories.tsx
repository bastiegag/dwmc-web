import type { Meta, StoryObj } from '@storybook/react-vite'
import { createBudget } from '@/test/fixtures/domain'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetPlanningSummary } from './BudgetPlanningSummary'

const summary = groupBudgetsBySection([
    createBudget({
        amount: 850,
        spent: 450,
        remaining: 400,
        progress: 52.9,
        category: {
            ...createBudget().category,
            id: 'category-needs',
            section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
        },
    }),
    createBudget({
        id: 'budget-wants',
        amount: 425,
        spent: 175,
        remaining: 250,
        progress: 41.2,
        category: {
            ...createBudget().category,
            id: 'category-wants',
            section: { id: 'section-wants', name: 'Wants', color: 'warning' },
        },
    }),
    createBudget({
        id: 'budget-savings',
        amount: 225,
        spent: 50,
        remaining: 175,
        progress: 22.2,
        category: {
            ...createBudget().category,
            id: 'category-savings',
            section: { id: 'section-savings', name: 'Savings', color: 'success' },
        },
    }),
])

const zeroSummary = groupBudgetsBySection([
    createBudget({ amount: 0, spent: 0, remaining: 0, progress: 0, isOverBudget: false }),
])

const meta = {
    title: 'Design System/Product/Budgets/Budget Planning Summary',
    component: BudgetPlanningSummary,
    tags: ['autodocs'],
    args: { sections: summary },
    parameters: {
        docs: {
            description: {
                component:
                    'Summarizes planned monthly spending by section. The chart and percentages use planned budget records only.',
            },
        },
    },
} satisfies Meta<typeof BudgetPlanningSummary>

export default meta
type Story = StoryObj<typeof meta>

export const PlannedDistribution: Story = {}

export const ZeroPlannedAmounts: Story = {
    args: { sections: zeroSummary },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const NoSections: Story = { args: { sections: [] } }

export const Desktop: Story = {
    args: { sections: summary },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const DarkTheme: Story = {
    args: { sections: summary },
    globals: { theme: 'dark' },
}
