import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { Button } from '@/components/ui'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import { TransactionOptionsState } from './TransactionOptionsState'
import TransactionDialog from './TransactionDialog'
import type { Account } from '@/features/accounts'
import type { SectionWithCategories } from '@/features/categories/types'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Chequing',
        type: 'CHECKING',
        startingBalance: 1200,
        currentBalance: 1200,
        goal: null,
        color: 'destructive',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
    {
        id: 'account-savings',
        name: 'Savings',
        type: 'SAVINGS',
        startingBalance: 4000,
        currentBalance: 4000,
        goal: 6000,
        color: 'success',
        icon: 'piggy-bank',
        isArchived: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = []

const initialValues: TransactionFormValues = {
    type: 'EXPENSE',
    amount: 84.32,
    date: '2026-10-15',
    accountId: 'account-chequing',
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: 'Neighbourhood Market',
    note: null,
}

const createValues: TransactionFormValues = {
    type: 'EXPENSE',
    amount: 0,
    date: '2026-10-15',
    accountId: null,
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: null,
    note: null,
}

const ControlledDialog = (args: ComponentProps<typeof TransactionDialog>) => {
    const [open, setOpen] = useState(true)

    return (
        <>
            <Button type="button" onClick={() => setOpen(true)}>
                Open transaction dialog
            </Button>
            <TransactionDialog {...args} open={open} onOpenChange={setOpen} />
        </>
    )
}

const meta = {
    title: 'Design System/Product/Transactions/Transaction Dialog',
    component: TransactionDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        mode: 'create',
        accounts,
        sections,
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Responsive transaction form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Pending saves and archives prevent dismissal.',
            },
        },
    },
    render: (args) => <ControlledDialog {...args} />,
} satisfies Meta<typeof TransactionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: { initialValues: createValues },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const Edit: Story = {
    args: { mode: 'edit', initialValues, onArchive: fn() },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}
export const MobileEdit: Story = {
    args: { mode: 'edit', initialValues, onArchive: fn() },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const MobileLongForm: Story = {
    args: {
        mode: 'edit',
        initialValues: {
            ...initialValues,
            merchant: 'A very long merchant name to verify responsive field wrapping',
            note: 'A detailed transaction note that remains usable while the form body scrolls independently from the persistent save and archive actions.',
        },
        onArchive: fn(),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const ArchiveConfirmation: Story = {
    args: { mode: 'edit', initialValues, onArchive: fn() },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive transaction' }),
        )
        await within(document.body).findByRole('alertdialog', {
            name: 'Archive transaction?',
        })
    },
}
export const ArchiveError: Story = {
    args: {
        mode: 'edit',
        initialValues,
        onArchive: async () => {
            throw new Error('Archive unavailable.')
        },
    },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive transaction' }),
        )
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Archive transaction?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        await within(confirmation).findByRole('alert')
    },
}
export const PendingArchive: Story = {
    args: {
        mode: 'edit',
        initialValues,
        onArchive: () => new Promise<void>(() => {}),
    },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive transaction' }),
        )
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Archive transaction?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        await within(confirmation).findByRole('button', { name: 'Archiving...' })
    },
}
export const Pending: Story = {
    args: { mode: 'edit', isPending: true, initialValues },
    play: async () => {
        const dialog = within(document.body).getByRole('dialog', { name: 'Edit transaction' })
        await userEvent.keyboard('{Escape}')
        await expect(dialog).toBeVisible()
        await expect(
            within(dialog).getByRole('button', { name: 'Close transaction dialog' }),
        ).toBeDisabled()
    },
}
export const ValidationErrors: Story = {
    args: { initialValues: createValues },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const ServerError: Story = {
    args: {
        initialValues,
        errorMessage: 'Unable to save transaction. Please try again.',
    },
}
export const OptionsLoading: Story = {
    args: {
        optionsState: (
            <TransactionOptionsState
                accounts={{
                    hasData: false,
                    isLoading: true,
                    isFetching: true,
                    error: null,
                    onRetry: fn(),
                }}
                categories={{
                    hasData: false,
                    isLoading: true,
                    isFetching: true,
                    error: null,
                    onRetry: fn(),
                }}
                showLoading
            />
        ),
    },
}
export const OptionsError: Story = {
    args: {
        optionsState: (
            <TransactionOptionsState
                accounts={{
                    hasData: false,
                    isLoading: false,
                    isFetching: false,
                    error: new Error('Accounts unavailable.'),
                    onRetry: fn(),
                }}
                categories={{
                    hasData: true,
                    isLoading: false,
                    isFetching: false,
                    error: null,
                    onRetry: fn(),
                }}
            />
        ),
    },
}
