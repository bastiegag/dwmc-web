import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@/test/utils/render'
import { AccountDialog } from './AccountDialog'

const editValues = {
    name: 'Emergency savings',
    type: 'SAVINGS' as const,
    startingBalance: 4200,
    goal: 6000,
    color: 'secondary' as const,
    icon: 'landmark' as const,
}

const ControlledAccountDialog = () => {
    const [open, setOpen] = useState(false)

    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Open account dialog
            </button>
            <AccountDialog open={open} mode="create" onOpenChange={setOpen} onSubmit={vi.fn()} />
        </>
    )
}

describe('AccountDialog', () => {
    it('restores focus to its opener after closing', async () => {
        const user = userEvent.setup()
        render(<ControlledAccountDialog />)

        const opener = screen.getByRole('button', { name: 'Open account dialog' })
        await user.click(opener)
        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Close account dialog' }))

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(opener).toHaveFocus()
    })

    it('does not close while a save is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()
        render(
            <AccountDialog
                open
                mode="create"
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('button', { name: 'Close account dialog' })).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
    })

    it('only offers archive in edit mode and requires explicit confirmation', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockResolvedValue(undefined)
        const onOpenChange = vi.fn()

        render(
            <AccountDialog
                open
                mode="edit"
                initialValues={editValues}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        const archiveButton = screen.getByRole('button', { name: 'Archive account' })
        await user.click(archiveButton)
        const confirmation = await screen.findByRole('alertdialog', { name: 'Archive account?' })
        expect(onArchive).not.toHaveBeenCalled()
        expect(confirmation).toBeInTheDocument()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(onArchive).not.toHaveBeenCalled()
        expect(archiveButton).toHaveFocus()
        expect(screen.getByLabelText(/Account name/)).toHaveValue('Emergency savings')

        await user.click(archiveButton)
        const reopenedConfirmation = screen.getByRole('alertdialog', { name: 'Archive account?' })
        await user.click(within(reopenedConfirmation).getByRole('button', { name: 'Archive' }))
        expect(onArchive).toHaveBeenCalledTimes(1)
        expect(onOpenChange).toHaveBeenCalledWith(false)
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('keeps archive errors accessible and prevents duplicate pending requests', async () => {
        const user = userEvent.setup()
        let resolveArchive: (() => void) | undefined
        const onArchive = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    resolveArchive = resolve
                }),
        )

        render(
            <AccountDialog
                open
                mode="edit"
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Archive account' }))
        const confirmation = await screen.findByRole('alertdialog', { name: 'Archive account?' })
        const confirmButton = within(confirmation).getByRole('button', { name: 'Archive' })
        await user.click(confirmButton)
        await waitFor(() =>
            expect(
                within(confirmation).getByRole('button', { name: 'Archiving...' }),
            ).toBeDisabled(),
        )
        await user.click(confirmButton)
        await user.keyboard('{Escape}')

        expect(onArchive).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        resolveArchive?.()
        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    })

    it('announces archive failures without closing either dialog', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockRejectedValue(new Error('Archive unavailable'))

        render(
            <AccountDialog
                open
                mode="edit"
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Archive account' }))
        const confirmation = await screen.findByRole('alertdialog', { name: 'Archive account?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Archive' }))

        expect(await within(confirmation).findByRole('alert')).toHaveTextContent(
            'Archive unavailable',
        )
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('dialog', { name: 'Edit account' })).toBeInTheDocument()
    })
})
