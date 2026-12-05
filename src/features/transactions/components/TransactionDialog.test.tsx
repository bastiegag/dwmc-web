import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@/test/utils/render'
import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'
import { createAccount } from '@/test/fixtures/domain'

const initialValues = {
    type: 'EXPENSE' as const,
    amount: 84.32,
    date: '2026-10-15',
    accountId: 'a1',
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: 'Neighbourhood Market',
    note: null,
}

describe('TransactionDialog', () => {
    it('does not close while a transaction submission is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <TransactionDialog
                open
                mode="create"
                accounts={[createAccount()]}
                sections={[]}
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        const dialog = screen.getByRole('dialog', { name: 'New Transaction' })
        const closeButton = screen.getByRole('button', { name: 'Close transaction dialog' })

        expect(closeButton).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(dialog).toBeInTheDocument()
        expect(onOpenChange).not.toHaveBeenCalledWith(false)
    })

    it('allows closing when no submission is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Close transaction dialog' }))

        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('hides archive in create mode and requires confirmation in edit mode', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockResolvedValue(undefined)
        const onOpenChange = vi.fn()

        const { rerender } = render(
            <TransactionDialog
                open
                mode="create"
                accounts={[createAccount()]}
                sections={[]}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )
        expect(
            screen.queryByRole('button', { name: 'Archive transaction' }),
        ).not.toBeInTheDocument()

        rerender(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        const archiveButton = screen.getByRole('button', { name: 'Archive transaction' })
        await user.click(archiveButton)
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Archive transaction?',
        })
        expect(onArchive).not.toHaveBeenCalled()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(onArchive).not.toHaveBeenCalled()
        expect(archiveButton).toHaveFocus()
        expect(screen.getByLabelText('Merchant (optional)')).toHaveValue('Neighbourhood Market')

        await user.click(archiveButton)
        const reopenedConfirmation = screen.getByRole('alertdialog', {
            name: 'Archive transaction?',
        })
        await user.click(within(reopenedConfirmation).getByRole('button', { name: 'Archive' }))
        expect(onArchive).toHaveBeenCalledTimes(1)
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('announces archive errors and prevents duplicate pending requests', async () => {
        const user = userEvent.setup()
        let resolveArchive: (() => void) | undefined
        const onArchive = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    resolveArchive = resolve
                }),
        )

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Archive transaction' }))
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Archive transaction?',
        })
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

    it('keeps archive failures visible for retry', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockRejectedValue(new Error('Archive request failed'))

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Archive transaction' }))
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Archive transaction?',
        })
        await user.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        expect(await within(confirmation).findByRole('alert')).toHaveTextContent(
            'Archive request failed',
        )
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('dialog', { name: 'Edit transaction' })).toBeInTheDocument()
        expect(screen.getByLabelText('Merchant (optional)')).toHaveValue('Neighbourhood Market')
    })
})
