import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransactionActivityCounts } from './TransactionActivityCounts'

const meta = {
    title: 'Features/Transactions/Overview/Activity Counts',
    component: TransactionActivityCounts,
} satisfies Meta<typeof TransactionActivityCounts>

export default meta
type Story = StoryObj<typeof meta>

export const MixedActivity: Story = {
    args: { counts: { income: 2, expense: 36, transfer: 4 } },
}

export const TransferOnly: Story = {
    args: { counts: { income: 0, expense: 0, transfer: 2 } },
}
