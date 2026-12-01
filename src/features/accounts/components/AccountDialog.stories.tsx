import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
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
                    'Responsive account form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Save errors keep it open; pending saves prevent dismissal.',
            },
        },
    },
} satisfies Meta<typeof AccountDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: {},
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Edit: Story = {
    args: { mode: 'edit', initialValues: editValues, onArchive: fn() },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const MobileEdit: Story = {
    args: { mode: 'edit', initialValues: editValues, onArchive: fn() },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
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

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.keyboard('{Escape}')
        await expect(canvas.getByRole('dialog', { name: 'Create account' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Close account dialog' })).toBeDisabled()
    },
}

export const SaveError: Story = {
    args: { errorMessage: 'Unable to save this account. Please try again.' },
}

export const ValidationErrors: Story = {
    args: {},
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Create account' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
