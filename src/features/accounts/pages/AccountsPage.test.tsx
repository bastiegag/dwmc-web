import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, within } from '@/test/utils/render'
import { AccountsPage } from '@/features/accounts/pages/AccountsPage'
import { createAccount } from '@/test/fixtures/domain'
import type { Account } from '@/features/accounts/types/account.types'
import { formatCurrency } from '@/lib/format-currency'

const createMock = vi.fn().mockResolvedValue(undefined)
const updateMock = vi.fn().mockResolvedValue(undefined)
const deleteMock = vi.fn().mockResolvedValue(undefined)
const refetchMock = vi.fn()

let accountsData: Account[] | undefined = []
let isLoading = false
let isError = false
let error: Error | null = null

vi.mock('@/features/accounts/hooks', () => ({
    useAccounts: () => ({
        data: accountsData,
        isLoading,
        isError,
        error,
        isFetching: false,
        refetch: refetchMock,
    }),
    useAccount: () => ({
        data: undefined,
        isFetching: false,
        refetch: vi.fn().mockResolvedValue({ isError: false, data: createAccount() }),
    }),
    useCreateAccount: () => ({ mutateAsync: createMock, isPending: false }),
    useUpdateAccount: () => ({ mutateAsync: updateMock, isPending: false }),
    useDeleteAccount: () => ({ mutateAsync: deleteMock, isPending: false }),
}))

describe('AccountsPage', () => {
    beforeEach(() => {
        accountsData = []
        isLoading = false
        isError = false
        error = null
        createMock.mockClear()
        updateMock.mockClear()
        deleteMock.mockClear()
        refetchMock.mockClear()
    })

    it('shows loading state while accounts are being fetched', async () => {
        isLoading = true

        render(<AccountsPage />)

        expect(screen.getByRole('status')).toHaveTextContent(/loading accounts/i)
    })

    it('shows empty state when no accounts exist', async () => {
        render(<AccountsPage />)

        expect(await screen.findByText(/no accounts yet/i)).toBeInTheDocument()
        expect(screen.queryByRole('region', { name: 'Account financial summary' })).toBeNull()
    })

    it('shows an error state when loading accounts fails', async () => {
        isError = true
        error = new Error('Accounts unavailable')
        accountsData = undefined

        render(<AccountsPage />)

        expect(await screen.findByText('Accounts unavailable')).toBeInTheDocument()
        expect(screen.queryByText(/no accounts yet/i)).not.toBeInTheDocument()
        await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))
        expect(refetchMock).toHaveBeenCalledTimes(1)
    })

    it('preserves account cards when a background refresh fails', () => {
        accountsData = [createAccount()]
        isError = true
        error = new Error('Refresh unavailable')

        render(<AccountsPage />)

        expect(screen.getByText('Refresh unavailable')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: /checking/i, level: 2 })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent(/refresh failed/i)
    })

    it('renders accounts from API response', async () => {
        accountsData = [createAccount()]

        render(<AccountsPage />)

        expect(await screen.findByText(createAccount().name)).toBeInTheDocument()
        // match numeric portion allowing for non-breaking spaces and locale separators
        const matches = await screen.findAllByText(/1\s*250[.,]\s*75/)
        expect(matches.length).toBeGreaterThanOrEqual(1)
    })

    it('shows the signed summary before active account cards and excludes archived accounts', () => {
        const checking = createAccount({
            name: 'Active checking',
            currentBalance: 100.1,
        })
        const creditCard = createAccount({
            id: 'credit-card',
            name: 'Negative balance',
            currentBalance: -25,
        })
        const archivedAccount = createAccount({
            id: 'archived-account',
            name: 'Archived account',
            currentBalance: 500,
            isArchived: true,
        })
        accountsData = [checking, creditCard, archivedAccount]

        render(<AccountsPage />)

        const summary = screen.getByRole('region', { name: 'Account financial summary' })
        const netBalanceSlide = screen.getByRole('group', {
            name: '1 of 4: Total net balance',
        })
        expect(netBalanceSlide.textContent?.replace(/\s/g, ' ')).toContain(
            formatCurrency(75.1).replace(/\s/g, ' '),
        )
        expect(screen.getByRole('heading', { name: 'Active checking' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Archived account' })).toBeNull()
        expect(
            summary.compareDocumentPosition(
                screen.getByRole('heading', { name: 'Active checking' }),
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy()
    })

    it('keeps account editing available from the full account card', async () => {
        const user = userEvent.setup()
        const account = createAccount()
        accountsData = [account]

        render(<AccountsPage />)

        await user.click(screen.getByRole('button', { name: `Edit ${account.name}` }))
        const dialog = await screen.findByRole('dialog', { name: 'Edit account' })
        await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

        expect(updateMock).toHaveBeenCalledTimes(1)
        const update = updateMock.mock.calls[0]?.[0]
        expect(update).toMatchObject({ id: account.id })
        expect(update?.input).not.toHaveProperty('currentBalance')
    })

    it('sends an intentionally edited current balance with the account patch', async () => {
        const user = userEvent.setup()
        const account = createAccount({ currentBalance: 1250 })
        accountsData = [account]

        render(<AccountsPage />)

        await user.click(screen.getByRole('button', { name: `Edit ${account.name}` }))
        const dialog = await screen.findByRole('dialog', { name: 'Edit account' })
        const balance = within(dialog).getByRole('textbox', { name: 'Current balance' })
        await user.clear(balance)
        await user.type(balance, '-25.5')
        await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

        expect(updateMock).toHaveBeenCalledWith({
            id: account.id,
            input: expect.objectContaining({ currentBalance: -25.5 }),
        })
    })

    it('offers an inline create action from the empty state', async () => {
        const user = userEvent.setup()
        render(<AccountsPage />)

        await user.click(await screen.findByRole('button', { name: 'Create account' }))

        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Current balance' })).toBeInTheDocument()
    })
})
