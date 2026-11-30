import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn, userEvent, within } from 'storybook/test'
import { AccountDialog } from './AccountDialog'
import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'

const editValues: AccountFormValues = {
    name: 'Emergency savings',
    type: 'SAVINGS',
    startingBalance: 4200,
    goal: 6000,
    color: 'secondary',
    icon: 'landmark',
}

const meta = {
    title: 'Design System/Product/Accounts/Account Dialog',
    component: AccountDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        mode: 'create',
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Controlled account create/edit dialog. Save errors keep the dialog open; pending saves prevent duplicate submissions and dismissal.',
            },
        },
    },
} satisfies Meta<typeof AccountDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = { args: {} }

export const Edit: Story = {
    args: { mode: 'edit', initialValues: editValues, onArchive: fn() },
}

export const ArchiveConfirmation: Story = {
    args: { mode: 'edit', initialValues: editValues, onArchive: fn() },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive account' }),
        )
        await within(document.body).findByRole('alertdialog', { name: 'Archive account?' })
    },
}

export const ArchiveError: Story = {
    args: {
        mode: 'edit',
        initialValues: editValues,
        onArchive: async () => {
            throw new Error('Archive unavailable.')
        },
    },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive account' }),
        )
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Archive account?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        await within(confirmation).findByRole('alert')
    },
}

export const PendingArchive: Story = {
    args: {
        mode: 'edit',
        initialValues: editValues,
        onArchive: () => new Promise<void>(() => {}),
    },
    play: async () => {
        await userEvent.click(
            within(document.body).getByRole('button', { name: 'Archive account' }),
        )
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Archive account?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        await within(confirmation).findByRole('button', { name: 'Archiving...' })
    },
}

export const Controlled: Story = {
    render: function ControlledRender() {
        const [open, setOpen] = useState(true)

        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>
                    Open account dialog
                </button>
                <AccountDialog open={open} mode="create" onOpenChange={setOpen} onSubmit={fn()} />
            </>
        )
    },
}

export const Pending: Story = { args: { isPending: true } }

export const SaveError: Story = {
    args: { errorMessage: 'Unable to save this account. Please try again.' },
}
