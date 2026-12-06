import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderHookWithQuery, waitFor } from '@/test/utils/render'
import { createAccount } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { dashboardQueryKeys } from '@/features/dashboard/hooks/use-monthly-summary'
import { accountQueryKeys } from './use-accounts'
import { useCreateAccountBalanceAdjustment } from './use-create-account-balance-adjustment'

describe('useCreateAccountBalanceAdjustment', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('updates account caches and invalidates balances and history without retrying unrelated queries', async () => {
        const account = createAccount({
            id: 'account-checking',
            startingBalance: 1000,
            currentBalance: 1000,
        })
        const { result, qc } = renderHookWithQuery(() => useCreateAccountBalanceAdjustment(), {
            setupClient: (client) => {
                client.setQueryData(accountQueryKeys.detail(account.id), account)
                client.setQueryData(accountQueryKeys.list(), [account])
                client.setQueryData(['transactions'], ['unchanged'])
            },
        })
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        const created = await result.current.mutateAsync({
            id: account.id,
            input: { actualBalance: 975.25, note: 'Statement' },
        })

        expect(created).toMatchObject({
            noOp: false,
            currentBalance: 975.25,
            adjustment: { amount: -24.75, previousBalance: 1000, resultingBalance: 975.25 },
        })
        expect(qc.getQueryData(accountQueryKeys.detail(account.id))).toMatchObject({
            currentBalance: 975.25,
        })
        expect(qc.getQueryData(accountQueryKeys.list())).toMatchObject([
            { id: account.id, currentBalance: 975.25 },
        ])
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: accountQueryKeys.lists() })
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: accountQueryKeys.detail(account.id),
        })
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: accountQueryKeys.balanceAdjustmentHistory(account.id),
        })
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dashboardQueryKeys.lists() })
        expect(invalidateSpy).toHaveBeenCalledTimes(4)
        expect(qc.getQueryData(['transactions'])).toEqual(['unchanged'])
    })

    it('accepts a successful no-op response', async () => {
        const { result } = renderHookWithQuery(() => useCreateAccountBalanceAdjustment())

        await expect(
            result.current.mutateAsync({
                id: 'account-checking',
                input: { actualBalance: 1000 },
            }),
        ).resolves.toMatchObject({ adjustment: null, currentBalance: 1000, noOp: true })
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
    })

    it('does not retry a failed reconciliation request', async () => {
        let requestCount = 0
        server.use(
            http.post('http://localhost:8787/accounts/:id/balance-adjustments', () => {
                requestCount += 1
                return HttpResponse.json(
                    { error: { code: 'INTERNAL_ERROR', message: 'Unavailable' } },
                    { status: 500 },
                )
            }),
        )
        const { result } = renderHookWithQuery(() => useCreateAccountBalanceAdjustment())

        await expect(
            result.current.mutateAsync({
                id: 'account-checking',
                input: { actualBalance: 1001 },
            }),
        ).rejects.toThrow()

        expect(requestCount).toBe(1)
    })
})
