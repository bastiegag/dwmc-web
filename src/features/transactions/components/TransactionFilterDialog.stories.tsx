import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@/components/ui'
import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import { formatMonthLabel, MonthNavigator } from '@/shared/month'
import TransactionFilterDialog from './TransactionFilterDialog'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Chequing',
        type: 'CHECKING',
        startingBalance: 1200,
        currentBalance: 1200,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'destructive',
        isArchived: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isArchived: false,
                createdAt: '2026-10-01T00:00:00.000Z',
                updatedAt: '2026-10-01T00:00:00.000Z',
            },
        ],
    },
]

const ControlledDialog = (args: ComponentProps<typeof TransactionFilterDialog>) => {
    const [open, setOpen] = useState(true)
    const [month, setMonth] = useState(args.month)
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)

    return (
        <>
            <Button type="button" onClick={() => setOpen(true)}>
                Open month and filters
            </Button>
            <TransactionFilterDialog
                {...args}
                open={open}
                month={month}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextMonth, nextFilters) => {
                    setMonth(nextMonth)
                    setFilters(nextFilters)
                    args.onApply(nextMonth, nextFilters)
                }}
            />
        </>
    )
}

const IntegratedMonthNavigator = (args: ComponentProps<typeof TransactionFilterDialog>) => {
    const [open, setOpen] = useState(false)
    const [month, setMonth] = useState(args.month)
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)

    return (
        <div className="w-full max-w-[420px]">
            <MonthNavigator
                label={formatMonthLabel(month, 'en-CA')}
                subtitle="23 transactions"
                onMonthClick={() => setOpen(true)}
            />
            <TransactionFilterDialog
                {...args}
                open={open}
                month={month}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextMonth, nextFilters) => {
                    setMonth(nextMonth)
                    setFilters(nextFilters)
                    args.onApply(nextMonth, nextFilters)
                }}
            />
        </div>
    )
}

const meta = {
    title: 'Design System/Product/Transactions/Month and Filters Dialog',
    component: TransactionFilterDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        month: '2026-11',
        filters: { search: '' },
        accounts,
        sections,
        onOpenChange: fn(),
        onApply: fn(),
    },
    render: (args) => <ControlledDialog {...args} />,
} satisfies Meta<typeof TransactionFilterDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MonthSelection: Story = {
    args: { month: '2026-11' },
}

export const ActiveFilters: Story = {
    args: {
        filters: {
            search: 'market',
            type: 'EXPENSE',
            accountId: 'account-chequing',
            categoryId: 'category-groceries',
        },
    },
}

export const ResetDraftFilters: Story = {
    args: { filters: { search: 'market', type: 'EXPENSE' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('tab', { name: 'Filters' }))
        await userEvent.click(canvas.getByRole('button', { name: 'Reset' }))
        await expect(canvas.getByLabelText('Search')).toHaveValue('')
    },
}

export const ApplySelection: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Next month' }))
        await userEvent.click(canvas.getByRole('button', { name: 'Apply' }))
        await expect(args.onApply).toHaveBeenCalledWith('2026-12', { search: '' })
    },
}

export const MonthNavigatorIntegration: Story = {
    args: { open: false },
    render: (args) => <IntegratedMonthNavigator {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Choose month: November 2026' }))
        const dialog = await canvas.findByRole('dialog', { name: 'Month & Filters' })
        await waitFor(() => expect(dialog).toBeVisible())
    },
}

export const MobileViewport: Story = {
    parameters: { viewport: { defaultViewport: 'mobile1' } },
}

export const DarkTheme: Story = {
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
