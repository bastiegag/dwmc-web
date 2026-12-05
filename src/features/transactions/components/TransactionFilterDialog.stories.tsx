import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@/components/ui'
import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import { PeriodNavigator } from '@/shared/period'
import type { Period } from '@/shared/period'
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
    const [period, setPeriod] = useState<Period>(args.period)
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)

    return (
        <>
            <Button type="button" onClick={() => setOpen(true)}>
                Open period and filters
            </Button>
            <TransactionFilterDialog
                {...args}
                open={open}
                period={period}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextPeriod, nextFilters) => {
                    setPeriod(nextPeriod)
                    setFilters(nextFilters)
                    args.onApply(nextPeriod, nextFilters)
                }}
            />
        </>
    )
}

const IntegratedPeriodNavigator = (args: ComponentProps<typeof TransactionFilterDialog>) => {
    const [open, setOpen] = useState(false)
    const [period, setPeriod] = useState<Period>(args.period)
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)
    const label =
        period.mode === 'monthly'
            ? 'November 2026'
            : period.mode === 'weekly'
              ? 'Nov 23 – Nov 29, 2026'
              : period.mode === 'yearly'
                ? String(period.year)
                : `${period.startDate} – ${period.endDate}`

    return (
        <div className="w-full max-w-[420px]">
            <PeriodNavigator
                label={label}
                subtitle="23 transactions"
                onPeriodClick={() => setOpen(true)}
            />
            <TransactionFilterDialog
                {...args}
                open={open}
                period={period}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextPeriod, nextFilters) => {
                    setPeriod(nextPeriod)
                    setFilters(nextFilters)
                    args.onApply(nextPeriod, nextFilters)
                }}
            />
        </div>
    )
}

const meta = {
    title: 'Design System/Product/Transactions/Period and Filters Dialog',
    component: TransactionFilterDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        period: { mode: 'monthly', month: '2026-11' },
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

export const WeeklySelection: Story = {
    args: { period: { mode: 'weekly', anchorDate: '2026-11-23' } },
}

export const MonthlySelection: Story = {
    args: { period: { mode: 'monthly', month: '2026-11' } },
}

export const YearlySelection: Story = {
    args: { period: { mode: 'yearly', year: 2026 } },
}

export const CustomRange: Story = {
    args: {
        period: { mode: 'custom', startDate: '2026-11-05', endDate: '2026-11-22' },
    },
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

export const CustomRangeValidationError: Story = {
    args: {
        period: { mode: 'custom', startDate: '2026-11-23', endDate: '2026-11-22' },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Apply' }))
        await expect(canvas.getByRole('alert')).toHaveTextContent(
            'End date must be on or after start date.',
        )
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
        await userEvent.click(canvas.getByRole('button', { name: 'Yearly' }))
        await userEvent.click(canvas.getByRole('button', { name: 'Apply' }))
        await expect(args.onApply).toHaveBeenCalledWith(
            { mode: 'yearly', year: 2026 },
            { search: '' },
        )
    },
}

export const PeriodNavigatorIntegration: Story = {
    args: { open: false },
    render: (args) => <IntegratedPeriodNavigator {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Choose period: November 2026' }))
        const dialog = await canvas.findByRole('dialog', { name: 'Period & Filters' })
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
