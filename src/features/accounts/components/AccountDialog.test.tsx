import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@/test/utils/render'
import { createAccount } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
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
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('restores focus to its opener after closing', async () => {
        const user = userEvent.setup()
        render(<ControlledAccountDialog />)

        const opener = screen.getByRole('button', { name: 'Open account dialog' })
        await user.click(opener)
        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Adjust balance:/i })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Balance adjustment history:/i }),
        ).not.toBeInTheDocument()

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

    it('shows reconciliation actions only for edited accounts and preserves unsaved values in nested drawers', async () => {
        const user = userEvent.setup()
        const account = createAccount({
            id: 'account-checking',
            startingBalance: 1000,
            currentBalance: 500,
        })
        render(
            <AccountDialog
                open
                mode="edit"
                account={account}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        const name = screen.getByRole('textbox', { name: 'Account name' })
        await user.clear(name)
        await user.type(name, 'Unsaved name')

        const adjustAction = await screen.findByRole('button', { name: /Adjust balance:/i })
        await waitFor(() => expect(adjustAction).toBeEnabled())
        await user.click(adjustAction)
        const adjustmentDrawer = await screen.findByRole('dialog', { name: 'Adjust balance' })
        expect(within(adjustmentDrawer).getByText(/1.000,00/)).toBeInTheDocument()
        const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
        expect(new Set(ids).size).toBe(ids.length)
        await user.keyboard('{Escape}')

        expect(screen.getByRole('dialog', { name: 'Edit account' })).toBeInTheDocument()
        expect(adjustAction).toHaveFocus()
        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Unsaved name')

        const historyAction = screen.getByRole('button', {
            name: /Balance adjustment history:/i,
        })
        await user.click(historyAction)
        expect(
            await screen.findByRole('dialog', { name: 'Balance adjustment history' }),
        ).toBeInTheDocument()
        expect(await screen.findByText('No balance adjustments yet.')).toBeInTheDocument()
        await user.keyboard('{Escape}')
        expect(screen.getByRole('dialog', { name: 'Edit account' })).toBeInTheDocument()
        expect(historyAction).toHaveFocus()
        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Unsaved name')
    })

    it('updates the displayed balance after a successful correction without resetting account fields', async () => {
        const user = userEvent.setup()
        const onAccountSubmit = vi.fn()
        const account = createAccount({
            id: 'account-checking',
            startingBalance: 1000,
            currentBalance: 1000,
        })
        let persistedBalance = 1000
        server.use(
            http.get('http://localhost:8787/accounts/account-checking', () =>
                HttpResponse.json({ data: { ...account, currentBalance: persistedBalance } }),
            ),
            http.post(
                'http://localhost:8787/accounts/account-checking/balance-adjustments',
                async ({ request }) => {
                    const input = (await request.json()) as {
                        actualBalance: number
                        note?: string | null
                    }
                    const previousBalance = persistedBalance
                    persistedBalance = input.actualBalance
                    return HttpResponse.json(
                        {
                            data: {
                                adjustment: {
                                    id: 'adjustment-1',
                                    accountId: account.id,
                                    amount: -50,
                                    previousBalance,
                                    resultingBalance: input.actualBalance,
                                    note: input.note ?? null,
                                    createdAt: '2026-12-01T10:00:00.000Z',
                                },
                                currentBalance: input.actualBalance,
                                noOp: false,
                            },
                        },
                        { status: 201 },
                    )
                },
            ),
        )
        render(
            <AccountDialog
                open
                mode="edit"
                account={account}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={onAccountSubmit}
            />,
        )

        const name = screen.getByRole('textbox', { name: 'Account name' })
        await user.clear(name)
        await user.type(name, 'Unsaved name')
        const adjustAction = await screen.findByRole('button', { name: /Adjust balance:/i })
        await waitFor(() => expect(adjustAction).toBeEnabled())
        await user.click(adjustAction)
        const adjustmentDrawer = await screen.findByRole('dialog', { name: 'Adjust balance' })
        const actualBalance = within(adjustmentDrawer).getByRole('textbox', {
            name: 'Actual balance',
        })
        await user.clear(actualBalance)
        await user.type(actualBalance, '950')
        await user.click(within(adjustmentDrawer).getByRole('button', { name: 'Adjust balance' }))

        await waitFor(() =>
            expect(
                screen.queryByRole('dialog', { name: 'Adjust balance' }),
            ).not.toBeInTheDocument(),
        )
        expect(screen.getByText(/950,00/)).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Unsaved name')
        expect(onAccountSubmit).not.toHaveBeenCalled()
    })

    it('keeps history available but does not allow adjustments for archived accounts', async () => {
        const user = userEvent.setup()
        render(
            <AccountDialog
                open
                mode="edit"
                account={createAccount({ id: 'account-archived', isArchived: true })}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.queryByRole('button', { name: /Adjust balance:/i })).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: /Balance adjustment history:/i }))
        expect(
            await screen.findByRole('dialog', { name: 'Balance adjustment history' }),
        ).toBeInTheDocument()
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
