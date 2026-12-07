import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@/test/utils/render'
import { within } from '@testing-library/react'
import { AccountsPage } from '@/features/accounts/pages/AccountsPage'
import { PrimaryActionButton } from '@/shared/primary-action'
import type { Account } from '@/features/accounts/types/account.types'
import { createAccount } from '@/test/fixtures/domain'

const createMock = vi.fn().mockResolvedValue(undefined)
const updateMock = vi.fn().mockResolvedValue(undefined)
const deleteMock = vi.fn().mockResolvedValue(undefined)

let accountsData: Account[] = []

vi.mock('@/features/accounts/hooks', () => ({
    useAccounts: () => ({ data: accountsData, isLoading: false, isError: false, error: null }),
    useAccount: () => ({
        data: undefined,
        isFetching: false,
        refetch: vi.fn().mockResolvedValue({ isError: false, data: createAccount() }),
    }),
    useAccountBalanceAdjustments: () => ({
        data: { data: [], meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 } },
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
    }),
    useCreateAccountBalanceAdjustment: () => ({
        mutateAsync: vi.fn(),
        isPending: false,
    }),
    useCreateAccount: () => ({ mutateAsync: createMock, isPending: false }),
    useUpdateAccount: () => ({ mutateAsync: updateMock, isPending: false }),
    useDeleteAccount: () => ({ mutateAsync: deleteMock, isPending: false }),
}))

describe('accounts forms and actions', () => {
    beforeEach(() => {
        accountsData = [createAccount()]
        createMock.mockReset().mockResolvedValue(undefined)
        updateMock.mockReset().mockResolvedValue(undefined)
        deleteMock.mockReset().mockResolvedValue(undefined)
        createMock.mockClear()
        updateMock.mockClear()
        deleteMock.mockClear()
    })

    it('archives an account only after confirming from its edit dialog', async () => {
        render(<AccountsPage />)
        const user = userEvent.setup()

        await user.click(screen.getByRole('button', { name: 'Edit Checking' }))
        const editDialog = screen.getByRole('dialog', { name: 'Edit account' })
        expect(
            within(editDialog).queryByRole('button', { name: 'Archive' }),
        ).not.toBeInTheDocument()

        await user.click(within(editDialog).getByRole('button', { name: 'Archive account' }))
        const confirmation = await screen.findByRole('alertdialog', { name: 'Archive account?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(deleteMock).not.toHaveBeenCalled()

        await user.click(within(editDialog).getByRole('button', { name: 'Archive account' }))
        const reopenedConfirmation = screen.getByRole('alertdialog', { name: 'Archive account?' })
        await user.click(within(reopenedConfirmation).getByRole('button', { name: 'Archive' }))
        await waitFor(() => expect(deleteMock).toHaveBeenCalledWith('a1'))
        expect(screen.getByRole('button', { name: 'Edit Checking' })).toHaveFocus()
    })

    it('creates an account from the primary action', async () => {
        const user = userEvent.setup()
        render(
            <>
                <AccountsPage />
                <PrimaryActionButton />
            </>,
        )

        await user.click(screen.getByRole('button', { name: /add account/i }))
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Savings')
        await user.click(screen.getByRole('button', { name: 'Create account' }))

        await waitFor(() =>
            expect(createMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'Savings',
                }),
            ),
        )
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('edits an existing account with its initial values', async () => {
        const user = userEvent.setup()
        render(<AccountsPage />)

        await user.click(screen.getByRole('button', { name: 'Edit Checking' }))
        expect(screen.getByRole('region', { name: 'Current account balance' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Adjust balance:/i })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Balance adjustment history:/i }),
        ).not.toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Edit account' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Checking')
        await user.clear(screen.getByRole('textbox', { name: 'Account name' }))
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Updated checking')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() =>
            expect(updateMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    id: 'a1',
                    input: expect.objectContaining({ name: 'Updated checking' }),
                }),
            ),
        )
    })
})
