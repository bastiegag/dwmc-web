import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { AccountBalanceAdjustmentDialog } from './AccountBalanceAdjustmentDialog'

const meta = {
    title: 'Design System/Product/Accounts/Balance Adjustment Dialog',
    component: AccountBalanceAdjustmentDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        accountName: 'Checking',
        currentBalance: 1250,
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Reconciles an account against its latest persisted balance. The backend calculates and records the signed correction.',
            },
        },
    },
} satisfies Meta<typeof AccountBalanceAdjustmentDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const PositiveCorrection: Story = {
    play: async () => {
        const input = within(document.body).getByRole('textbox', { name: 'Actual balance' })
        await userEvent.clear(input)
        await userEvent.type(input, '1300')
        const preview = within(document.body).getByTestId('balance-correction-preview')
        await expect(preview).toBeVisible()
        await expect(preview).toHaveTextContent('+')
    },
}

export const NegativeCorrection: Story = {
    args: { currentBalance: 1300 },
    play: async () => {
        const input = within(document.body).getByRole('textbox', { name: 'Actual balance' })
        await userEvent.clear(input)
        await userEvent.type(input, '1200')
        await expect(
            within(document.body).getByTestId('balance-correction-preview'),
        ).toHaveTextContent('-')
    },
}

export const NegativeBalance: Story = {
    args: { currentBalance: -50 },
    play: async () => {
        const input = within(document.body).getByRole('textbox', { name: 'Actual balance' })
        await userEvent.clear(input)
        await userEvent.type(input, '-25')
    },
}

export const NoChanges: Story = {}

export const Invalid: Story = {
    play: async () => {
        const input = within(document.body).getByRole('textbox', { name: 'Actual balance' })
        await userEvent.clear(input)
        await userEvent.type(input, '10000000000')
        await within(document.body).findByText(/supported range/i)
    },
}

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        await expect(
            within(document.body).getByRole('textbox', { name: 'Actual balance' }),
        ).toBeDisabled()
        await expect(
            within(document.body).getByRole('textbox', { name: 'Note (optional)' }),
        ).toBeDisabled()
    },
}

export const ApiError: Story = {
    args: { errorMessage: 'The latest balance could not be reconciled.' },
}

export const Mobile: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    globals: { theme: 'dark' },
}
