import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { createBudget } from '@/test/fixtures/domain'
import { BudgetCategoryDetailsDrawer } from './BudgetCategoryDetailsDrawer'

const meta = {
    title: 'Design System/Product/Budgets/Budget Category Details Drawer',
    component: BudgetCategoryDetailsDrawer,
    tags: ['autodocs'],
    args: {
        budget: createBudget({
            amount: 500,
            spent: 575,
            remaining: -75,
            progress: 115,
            isOverBudget: true,
        }),
        onOpenChange: fn(),
        onEdit: fn(),
        onViewTransactions: fn(),
    },
} satisfies Meta<typeof BudgetCategoryDetailsDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const OverBudget: Story = {}

export const WithinBudget: Story = {
    args: {
        budget: createBudget({
            amount: 500,
            spent: 300,
            remaining: 200,
            progress: 60,
            isOverBudget: false,
        }),
    },
}

export const ZeroBudget: Story = {
    args: {
        budget: createBudget({
            amount: 0,
            spent: 25,
            remaining: -25,
            progress: 100,
            isOverBudget: true,
        }),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
