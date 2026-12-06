import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import type { AccountBalanceAdjustmentHistoryResponse } from '@/features/accounts/types/account.types'
import { AccountBalanceAdjustmentHistoryDialog } from './AccountBalanceAdjustmentHistoryDialog'

const adjustment = {
    id: 'adjustment-1',
    accountId: 'account-checking',
    amount: -20,
    previousBalance: 1250,
    resultingBalance: 1230,
    note: 'Reconciled against the bank statement.',
    createdAt: '2026-12-01T10:30:00.000Z',
}

const history: AccountBalanceAdjustmentHistoryResponse = {
    data: [
        adjustment,
        {
            ...adjustment,
            id: 'adjustment-2',
            amount: 50,
            previousBalance: 1180,
            resultingBalance: 1230,
            note: null,
            createdAt: '2026-11-15T16:45:00.000Z',
        },
    ],
    meta: { page: 1, pageSize: 25, total: 30, totalPages: 2 },
}

const meta = {
    title: 'Design System/Product/Accounts/Balance Adjustment History Dialog',
    component: AccountBalanceAdjustmentHistoryDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        accountName: 'Checking',
        history,
        page: 1,
        onOpenChange: fn(),
        onPageChange: fn(),
        onRetry: fn(),
    },
    parameters: {
        docs: {
            description: {
                component: 'Read-only, paginated history of immutable account balance corrections.',
            },
        },
    },
} satisfies Meta<typeof AccountBalanceAdjustmentHistoryDialog>

export default meta
type Story = StoryObj<typeof meta>

export const PopulatedHistory: Story = {}

export const EmptyHistory: Story = {
    args: {
        history: { data: [], meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 } },
    },
}

export const Loading: Story = { args: { history: undefined, isLoading: true } }

export const Error: Story = {
    args: {
        history: undefined,
        isError: true,
        errorMessage: 'The history service is unavailable.',
    },
}

export const Pagination: Story = { args: { page: 2 } }

export const LongNotes: Story = {
    args: {
        history: {
            ...history,
            data: [
                {
                    ...adjustment,
                    note: 'This is a longer reconciliation note describing the statement date, the source balance, and the reason a correction was necessary. '.repeat(
                        4,
                    ),
                },
            ],
        },
    },
}
