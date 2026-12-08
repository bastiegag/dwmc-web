import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { AccountCard } from './AccountCard'
import type { Account } from '@/features/accounts/types/account.types'
import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

const account: Account = {
    id: 'account-chequing',
    name: 'Chequing',
    type: 'CHECKING',
    startingBalance: 1200,
    currentBalance: 2450.5,
    goal: null,
    color: 'destructive',
    icon: 'wallet',
    isArchived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
}

const savings: Account = {
    ...account,
    id: 'account-savings',
    name: 'Emergency savings',
    type: 'SAVINGS',
    currentBalance: 4200,
    goal: 6000,
    color: 'secondary',
    icon: 'landmark',
}

const accountTypes: { type: Account['type']; name: string }[] = [
    { type: 'CHECKING', name: 'Checking' },
    { type: 'SAVINGS', name: 'Savings' },
    { type: 'CREDIT_CARD', name: 'Credit card' },
    { type: 'CASH', name: 'Cash' },
    { type: 'INVESTMENT', name: 'Investment' },
    { type: 'LOAN', name: 'Loan' },
    { type: 'OTHER', name: 'Other' },
]

const meta = {
    title: 'Design System/Product/Accounts/Account Card',
    component: AccountCard,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Select the full account card to edit it. Savings accounts with a positive goal include a progress indicator.',
            },
        },
    },
    args: { onEdit: fn() },
} satisfies Meta<typeof AccountCard>

export default meta
type Story = StoryObj<typeof meta>

export const Chequing: Story = { args: { account } }
export const SavingsGoal: Story = { args: { account: savings } }

export const SavingsWithoutGoal: Story = {
    args: { account: { ...savings, id: 'account-savings-no-goal', goal: null } },
}

export const SavingsGoalReached: Story = {
    args: {
        account: { ...savings, id: 'account-savings-goal-reached', currentBalance: 6000 },
    },
}

export const SavingsGoalExceeded: Story = {
    args: {
        account: { ...savings, id: 'account-savings-goal-exceeded', currentBalance: 7500 },
    },
}

export const Default: Story = { args: { account } }

export const ZeroBalance: Story = {
    args: { account: { ...account, id: 'account-zero', name: 'Zero balance', currentBalance: 0 } },
}

export const NegativeBalance: Story = {
    args: {
        account: {
            ...account,
            id: 'account-negative',
            name: 'Credit card',
            type: 'CREDIT_CARD',
            currentBalance: -1250.75,
        },
    },
}

export const LargeBalance: Story = {
    args: {
        account: { ...account, id: 'account-large', currentBalance: 123456789.99 },
    },
}

export const LongAccountName: Story = {
    args: {
        account: {
            ...account,
            id: 'account-long-name',
            name: 'Primary household chequing account for everyday expenses',
        },
    },
}

export const InvalidIconFallback: Story = {
    args: {
        account: { ...account, icon: 'unregistered-icon' as Account['icon'], color: 'success' },
    },
}

export const InvalidColorFallback: Story = {
    args: {
        account: { ...account, icon: 'wallet', color: 'unregistered-color' as Account['color'] },
    },
}

export const ClickToEdit: Story = {
    args: { account, onEdit: fn() },
}

export const DifferentAccountColors: Story = {
    args: { account },
    render: (args) => (
        <div className="grid gap-4 sm:grid-cols-2">
            {SEMANTIC_COLOR_OPTIONS.map(({ value: color }, index) => (
                <AccountCard
                    key={color}
                    {...args}
                    account={{
                        ...account,
                        id: `account-color-${color}`,
                        name: `${color} account`,
                        color,
                        icon: index === 0 ? 'wallet' : 'landmark',
                    }}
                />
            ))}
        </div>
    ),
}

export const DifferentAccountTypes: Story = {
    args: { account },
    render: (args) => (
        <div className="grid gap-4 sm:grid-cols-2">
            {accountTypes.map(({ type, name }) => (
                <AccountCard
                    key={type}
                    {...args}
                    account={{
                        ...account,
                        id: `account-${type.toLowerCase()}`,
                        name,
                        type,
                    }}
                />
            ))}
        </div>
    ),
}
