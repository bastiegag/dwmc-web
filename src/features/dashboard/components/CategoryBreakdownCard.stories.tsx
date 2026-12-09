import type { Meta, StoryObj } from '@storybook/react-vite'

import type { SummaryCategoryBreakdown } from '@/features/dashboard/types/summary.types'

import { CategoryBreakdownCard } from './CategoryBreakdownCard'

const meta = {
    title: 'Design System/Product/Dashboard/Category Breakdown Card',
    component: CategoryBreakdownCard,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Displays category totals and percentages provided by the monthly summary API.',
            },
        },
    },
} satisfies Meta<typeof CategoryBreakdownCard>

export default meta
type Story = StoryObj<typeof meta>

const categories: SummaryCategoryBreakdown[] = [
    {
        categoryId: 'category-groceries',
        name: 'Groceries',
        icon: 'shopping-bag',
        section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
        total: 720,
        transactionCount: 8,
        percentage: 42.5,
    },
    {
        categoryId: 'category-household',
        name: 'Household supplies and other recurring home essentials',
        icon: null,
        section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
        total: 125,
        transactionCount: 3,
        percentage: 7.4,
    },
]

export const Default: Story = {
    args: { title: 'Top expense categories', items: categories },
}
export const Empty: Story = {
    args: { title: 'Top expense categories', items: [] },
}
export const ZeroSpending: Story = {
    args: {
        title: 'Top expense categories',
        items: [{ ...categories[0], total: 0, transactionCount: 0, percentage: 0 }],
    },
}
export const LongCategoryName: Story = {
    args: {
        title: 'Top expense categories',
        items: [
            {
                ...categories[0],
                name: 'An exceptionally long category name used to check wrapping at narrow widths',
                total: 123456789.99,
                percentage: 100,
            },
        ],
    },
}

export const InvalidProgressAndFallbacks: Story = {
    args: {
        title: 'Top expense categories',
        items: [
            {
                categoryId: 'category-unknown',
                name: 'Other',
                icon: 'not-a-finance-icon',
                section: { id: 'section-unknown', name: 'Other', color: 'not-a-semantic-color' },
                total: 123456789.99,
                transactionCount: 2,
                percentage: 140,
            },
        ],
    },
}

export const InvalidIconWithValidSectionColor: Story = {
    args: {
        title: 'Top expense categories',
        items: [
            {
                ...categories[0],
                icon: 'not-a-finance-icon',
                section: { id: 'section-needs', name: 'Needs', color: 'success' },
            },
        ],
    },
}

export const Mobile: Story = {
    args: { title: 'Top expense categories', items: categories },
    render: (args) => (
        <div className="max-w-[320px]">
            <CategoryBreakdownCard {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    args: { title: 'Top expense categories', items: categories },
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <CategoryBreakdownCard {...args} />
        </div>
    ),
}
