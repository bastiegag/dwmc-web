import { useQuery } from '@tanstack/react-query'
import { getAccount, getAccounts } from '@/features/accounts/api/accounts.api'
import type { GetAccountsParams } from '@/features/accounts/types/account.types'

export const accountQueryKeys = {
    all: ['accounts'] as const,
    lists: () => [...accountQueryKeys.all, 'list'] as const,
    list: (filters?: GetAccountsParams) => [...accountQueryKeys.lists(), filters ?? {}] as const,
    detail: (id: string) => [...accountQueryKeys.all, 'detail', id] as const,
    balanceAdjustmentHistory: (id: string) =>
        [...accountQueryKeys.all, 'balance-adjustment-history', id] as const,
    balanceAdjustmentHistoryPage: (id: string, page: number, pageSize: number) =>
        [...accountQueryKeys.balanceAdjustmentHistory(id), { page, pageSize }] as const,
}

export const useAccounts = (params?: GetAccountsParams) => {
    return useQuery({
        queryKey: accountQueryKeys.list(params),
        queryFn: () => getAccounts(params),
    })
}

export const useAccount = (id: string | undefined, enabled = true) => {
    return useQuery({
        queryKey: accountQueryKeys.detail(id ?? ''),
        queryFn: () => getAccount(id ?? ''),
        enabled: Boolean(id) && enabled,
    })
}
