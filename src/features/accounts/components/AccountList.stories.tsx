import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { AccountList } from './AccountList'
import type { Account } from '@/features/accounts/types/account.types'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Daily chequing',
        type: 'CHECKING',
        startingBalance: 1200,
        currentBalance: 2450.5,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'account-savings',
        name: 'Emergency savings',
        type: 'SAVINGS',
        startingBalance: 4200,
        currentBalance: 4200,
        goal: 6000,
        color: 'success',
        icon: 'piggy-bank',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
]

const meta = {
    title: 'Design System/Product/Accounts/Account List',
    component: AccountList,
    tags: ['autodocs'],
    args: { accounts, onEdit: fn() },
    parameters: { layout: 'padded' },
} satisfies Meta<typeof AccountList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const ClickToEdit: Story = { args: { accounts, onEdit: fn() } }
export const Mobile: Story = {
    render: (args) => (
        <div className="max-w-[360px]">
            <AccountList {...args} />
        </div>
    ),
}
export const DarkTheme: Story = {
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <AccountList {...args} />
        </div>
    ),
}
