import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { createBudget } from '@/test/fixtures/domain'
import { BudgetCategoryItem } from './BudgetCategoryItem'

const budget = createBudget({
    amount: 650,
    spent: 420,
    remaining: 230,
    progress: 64.6,
    isOverBudget: false,
})

const meta = {
    title: 'Design System/Product/Budgets/Budget Category Item',
    component: BudgetCategoryItem,
    tags: ['autodocs'],
    args: { budget, view: 'plan', onEdit: fn() },
    parameters: {
        docs: {
            description: {
                component:
                    'A flat, full-row budget action with a semantic category badge and view-specific monetary details.',
            },
        },
    },
} satisfies Meta<typeof BudgetCategoryItem>

export default meta
type Story = StoryObj<typeof meta>

export const Planned: Story = {}

export const Remaining: Story = { args: { view: 'remaining' } }

export const OverBudget: Story = {
    args: {
        budget: {
            ...budget,
            spent: 700,
            remaining: -50,
            progress: 107.7,
            isOverBudget: true,
        },
        view: 'remaining',
    },
}

export const ArchivedCategoryBudget: Story = {
    args: {
        budget: {
            ...budget,
            category: {
                ...budget.category,
                name: 'Archived category with an existing budget',
            },
        },
    },
}

export const LongCategoryName: Story = {
    args: {
        budget: {
            ...budget,
            category: {
                ...budget.category,
                name: 'A very long category name for responsive layout review',
            },
        },
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
