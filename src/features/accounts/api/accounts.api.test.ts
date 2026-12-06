import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/api-client'
import { createAccount as createAccountFixture } from '@/test/fixtures/domain'
import {
    createAccount,
    createAccountBalanceAdjustment,
    deleteAccount,
    getAccountBalanceAdjustments,
    getAccount,
    getAccounts,
    updateAccount,
} from './accounts.api'

vi.mock('@/lib/api-client', () => ({
    apiClient: vi.fn(),
}))

describe('accounts API', () => {
    beforeEach(() => {
        vi.mocked(apiClient).mockReset()
    })

    it('serializes account filters and supports an empty query', async () => {
        vi.mocked(apiClient).mockResolvedValue({ data: [] })

        await expect(getAccounts({ type: 'SAVINGS', includeArchived: true })).resolves.toEqual([])
        await expect(getAccounts({})).resolves.toEqual([])
        await expect(getAccounts()).resolves.toEqual([])

        expect(apiClient).toHaveBeenNthCalledWith(1, '/accounts?type=SAVINGS&includeArchived=true')
        expect(apiClient).toHaveBeenNthCalledWith(2, '/accounts')
        expect(apiClient).toHaveBeenNthCalledWith(3, '/accounts')
    })

    it('unwraps account responses and sends CRUD requests', async () => {
        const account = createAccountFixture()
        vi.mocked(apiClient)
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })

        await expect(getAccount(account.id)).resolves.toEqual(account)
        await expect(
            createAccount({
                name: 'Savings',
                type: 'SAVINGS',
                startingBalance: 0,
                goal: null,
                color: 'primary',
                icon: 'wallet',
            }),
        ).resolves.toEqual(account)
        await expect(updateAccount(account.id, { name: 'Updated' })).resolves.toEqual(account)
        await expect(deleteAccount(account.id)).resolves.toBeUndefined()

        expect(apiClient).toHaveBeenNthCalledWith(
            2,
            '/accounts',
            expect.objectContaining({ method: 'POST' }),
        )
        expect(apiClient).toHaveBeenNthCalledWith(3, `/accounts/${account.id}`, {
            method: 'PATCH',
            body: { name: 'Updated' },
        })
        expect(apiClient).toHaveBeenNthCalledWith(4, `/accounts/${account.id}`, {
            method: 'DELETE',
        })
    })

    it('sends actual balance and optional note and unwraps the correction result', async () => {
        const result = {
            adjustment: {
                id: 'adj-1',
                accountId: 'account-1',
                amount: -20,
                previousBalance: 1250,
                resultingBalance: 1230,
                note: 'Statement',
                createdAt: '2026-12-01T10:00:00.000Z',
            },
            currentBalance: 1230,
            noOp: false,
        }
        vi.mocked(apiClient).mockResolvedValue({ data: result })

        await expect(
            createAccountBalanceAdjustment('account-1', {
                actualBalance: 1230,
                note: 'Statement',
            }),
        ).resolves.toEqual(result)
        expect(apiClient).toHaveBeenCalledWith('/accounts/account-1/balance-adjustments', {
            method: 'POST',
            body: { actualBalance: 1230, note: 'Statement' },
        })
    })

    it('retrieves paginated adjustment history using the backend envelope', async () => {
        const response = {
            data: [],
            meta: { page: 2, pageSize: 10, total: 11, totalPages: 2 },
        }
        vi.mocked(apiClient).mockResolvedValue(response)

        await expect(
            getAccountBalanceAdjustments('account-1', { page: 2, pageSize: 10 }),
        ).resolves.toEqual(response)
        expect(apiClient).toHaveBeenCalledWith(
            '/accounts/account-1/balance-adjustments?page=2&pageSize=10',
        )
    })

    it('uses the backend defaults for adjustment history pagination', async () => {
        vi.mocked(apiClient).mockResolvedValue({
            data: [],
            meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
        })

        await getAccountBalanceAdjustments('account-1')

        expect(apiClient).toHaveBeenCalledWith(
            '/accounts/account-1/balance-adjustments?page=1&pageSize=25',
        )
    })
})
