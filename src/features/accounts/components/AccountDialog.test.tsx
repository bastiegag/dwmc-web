import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@/test/utils/render'
import { createAccount } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { AccountDialog } from './AccountDialog'

const { featureFlags } = vi.hoisted(() => ({
    featureFlags: { accountBalanceAdjustments: true },
}))

vi.mock('@/app/config/feature-flags', () => ({ FEATURE_FLAGS: featureFlags }))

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
        featureFlags.accountBalanceAdjustments = true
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

    it('hides adjustment actions and skips history requests while the feature is disabled', async () => {
        featureFlags.accountBalanceAdjustments = false
        let historyRequests = 0
        const account = createAccount({ id: 'account-adjustments-disabled' })
        server.use(
            http.get(
                'http://localhost:8787/accounts/account-adjustments-disabled/balance-adjustments',
                () => {
                    historyRequests += 1
                    return HttpResponse.json({
                        data: [],
                        meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
                    })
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
                onSubmit={vi.fn()}
            />,
        )

        const currentBalance = screen.getByRole('region', { name: 'Current account balance' })
        expect(currentBalance).toHaveTextContent('Current balance')
        expect(currentBalance).not.toHaveClass('border-b', 'pb-4', 'space-y-2')
        expect(
            screen.getByRole('textbox', { name: 'Starting balance (at setup, optional)' }),
        ).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Adjust balance:/i })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Balance adjustment history:/i }),
        ).not.toBeInTheDocument()
        expect(screen.queryByRole('dialog', { name: 'Adjust balance' })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('dialog', { name: 'Balance adjustment history' }),
        ).not.toBeInTheDocument()
        expect(historyRequests).toBe(0)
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

    it('requires an unsaved starting balance to be saved or discarded before reconciliation', async () => {
        const user = userEvent.setup()
        const account = createAccount({ id: 'account-starting-balance', currentBalance: 500 })
        server.use(
            http.get('http://localhost:8787/accounts/account-starting-balance', () =>
                HttpResponse.json({ data: account }),
            ),
        )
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

        const adjustAction = await screen.findByRole('button', { name: /Adjust balance:/i })
        await waitFor(() => expect(adjustAction).toBeEnabled())
        const startingBalance = screen.getByRole('textbox', {
            name: 'Starting balance (at setup, optional)',
        })
        await user.clear(startingBalance)
        await user.type(startingBalance, '4300')

        expect(adjustAction).toBeDisabled()
        expect(screen.getByRole('status')).toHaveTextContent(
            'Save or discard your starting balance change before reconciling.',
        )

        await user.clear(startingBalance)
        await user.type(startingBalance, '4200')
        await waitFor(() => expect(adjustAction).toBeEnabled())
    })

    it('does not open reconciliation if the account becomes archived during refresh', async () => {
        const user = userEvent.setup()
        const account = createAccount({ id: 'account-newly-archived', isArchived: false })
        let detailRequests = 0
        server.use(
            http.get('http://localhost:8787/accounts/account-newly-archived', () => {
                detailRequests += 1
                return HttpResponse.json({
                    data: { ...account, isArchived: detailRequests > 1 },
                })
            }),
        )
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

        const adjustAction = await screen.findByRole('button', { name: /Adjust balance:/i })
        await waitFor(() => expect(adjustAction).toBeEnabled())
        await user.click(adjustAction)

        await waitFor(() =>
            expect(
                screen.queryByRole('dialog', { name: 'Adjust balance' }),
            ).not.toBeInTheDocument(),
        )
        expect(screen.queryByRole('button', { name: /Adjust balance:/i })).not.toBeInTheDocument()
    })

    it('does not open reconciliation after the parent drawer closes during balance refresh', async () => {
        const user = userEvent.setup()
        const account = createAccount({ id: 'account-close-during-refresh' })
        let detailRequests = 0
        let resolveRefresh: (() => void) | undefined
        server.use(
            http.get('http://localhost:8787/accounts/account-close-during-refresh', async () => {
                detailRequests += 1
                if (detailRequests === 1) return HttpResponse.json({ data: account })
                return await new Promise((resolve) => {
                    resolveRefresh = () => resolve(HttpResponse.json({ data: account }))
                })
            }),
        )
        const onOpenChange = vi.fn()
        const props = {
            mode: 'edit' as const,
            account,
            initialValues: editValues,
            onOpenChange,
            onSubmit: vi.fn(),
        }
        const { rerender } = render(<AccountDialog open {...props} />)

        const adjustAction = await screen.findByRole('button', { name: /Adjust balance:/i })
        await user.click(adjustAction)
        await waitFor(() => expect(resolveRefresh).toBeDefined())
        expect(adjustAction).toBeDisabled()
        await user.click(adjustAction)
        expect(detailRequests).toBe(2)
        expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
        rerender(<AccountDialog open={false} {...props} />)
        resolveRefresh?.()

        await waitFor(() =>
            expect(
                screen.queryByRole('dialog', { name: 'Adjust balance' }),
            ).not.toBeInTheDocument(),
        )
    })

    it('does not open reconciliation for a different account after switching during refresh', async () => {
        const user = userEvent.setup()
        const account = createAccount({ id: 'account-before-switch', name: 'Before switch' })
        const otherAccount = createAccount({ id: 'account-after-switch', name: 'After switch' })
        let firstAccountRequests = 0
        let otherAccountRequests = 0
        let resolveRefresh: (() => void) | undefined
        server.use(
            http.get('http://localhost:8787/accounts/:id', async ({ params }) => {
                if (params.id !== account.id) {
                    otherAccountRequests += 1
                    return HttpResponse.json({ data: otherAccount })
                }
                firstAccountRequests += 1
                if (firstAccountRequests === 1) return HttpResponse.json({ data: account })
                return await new Promise((resolve) => {
                    resolveRefresh = () => resolve(HttpResponse.json({ data: account }))
                })
            }),
        )
        const props = {
            mode: 'edit' as const,
            initialValues: editValues,
            onOpenChange: vi.fn(),
            onSubmit: vi.fn(),
        }
        const { rerender } = render(<AccountDialog open account={account} {...props} />)

        await user.click(await screen.findByRole('button', { name: /Adjust balance:/i }))
        await waitFor(() => expect(resolveRefresh).toBeDefined())
        rerender(<AccountDialog open account={otherAccount} {...props} />)
        await waitFor(() => expect(otherAccountRequests).toBeGreaterThan(0))
        resolveRefresh?.()

        await waitFor(() =>
            expect(
                screen.queryByRole('dialog', { name: 'Adjust balance' }),
            ).not.toBeInTheDocument(),
        )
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
