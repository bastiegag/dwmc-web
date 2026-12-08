import type { Meta, StoryObj } from '@storybook/react-vite'
import { AccountsSummary } from './AccountsSummary'
import type { Account, AccountType } from '@/features/accounts/types/account.types'

const storyAccount = (
    id: string,
    name: string,
    type: AccountType,
    currentBalance: number,
    overrides: Partial<Account> = {},
): Account => ({
    id,
    name,
    type,
    startingBalance: currentBalance,
    currentBalance,
    goal: type === 'SAVINGS' ? 10000 : null,
    color: 'primary',
    icon: 'wallet',
    isArchived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
})

const positiveAccounts = [
    storyAccount('checking', 'Chequing', 'CHECKING', 3500),
    storyAccount('savings', 'Savings', 'SAVINGS', 8000, {
        color: 'success',
        icon: 'piggy-bank',
    }),
    storyAccount('credit-card', 'Credit card', 'CREDIT_CARD', -1200, {
        color: 'warning',
        icon: 'credit-card',
    }),
    storyAccount('investment', 'Investments', 'INVESTMENT', 12500, {
        color: 'secondary',
        icon: 'landmark',
    }),
]

const meta = {
    title: 'Design System/Product/Accounts/Accounts Summary',
    component: AccountsSummary,
    tags: ['autodocs'],
    args: { accounts: positiveAccounts },
    parameters: {
        docs: {
            description: {
                component:
                    'A four-indicator account summary with native horizontal scrolling, snap points, and accessible manual navigation. It does not auto-rotate. Use the viewport and theme toolbar to inspect responsive and themed layouts.',
            },
        },
        layout: 'padded',
    },
} satisfies Meta<typeof AccountsSummary>

export default meta
type Story = StoryObj<typeof meta>

export const PositiveNetBalance: Story = {}

export const NegativeNetBalance: Story = {
    args: {
        accounts: [
            storyAccount('checking', 'Chequing', 'CHECKING', 500),
            storyAccount('loan', 'Loan', 'LOAN', -1800, {
                color: 'destructive',
                icon: 'landmark',
            }),
        ],
    },
}

export const ZeroBalance: Story = {
    args: {
        accounts: [
            storyAccount('checking', 'Chequing', 'CHECKING', 0),
            storyAccount('credit-card', 'Credit card', 'CREDIT_CARD', 0),
        ],
    },
}

export const AssetsAndLiabilities: Story = { args: { accounts: positiveAccounts } }

export const MultipleAccountTypes: Story = {
    args: {
        accounts: [
            storyAccount('checking', 'Chequing', 'CHECKING', 2500),
            storyAccount('savings', 'Savings', 'SAVINGS', 7000, { goal: 10000 }),
            storyAccount('card', 'Credit card', 'CREDIT_CARD', 150),
            storyAccount('cash', 'Cash', 'CASH', 120),
            storyAccount('investments', 'Investments', 'INVESTMENT', 9400),
            storyAccount('loan', 'Loan', 'LOAN', -14500),
            storyAccount('other', 'Other account', 'OTHER', -25),
        ],
    },
}

export const LightTheme: Story = {
    render: (args) => (
        <div className="light rounded-xl bg-background p-4">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const Mobile: Story = {
    render: (args) => (
        <div className="max-w-[360px]">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const Desktop: Story = {
    render: (args) => (
        <div className="w-full max-w-4xl">
            <AccountsSummary {...args} />
        </div>
    ),
}
