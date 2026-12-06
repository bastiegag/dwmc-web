import { useQuery } from '@tanstack/react-query'
import { getAccountBalanceAdjustments } from '@/features/accounts/api/accounts.api'
import { accountQueryKeys } from './use-accounts'

export const useAccountBalanceAdjustments = (
    accountId: string | undefined,
    page: number,
    pageSize = 25,
    enabled = true,
) => {
    return useQuery({
        queryKey: accountQueryKeys.balanceAdjustmentHistoryPage(accountId ?? '', page, pageSize),
        queryFn: () => getAccountBalanceAdjustments(accountId ?? '', { page, pageSize }),
        enabled: Boolean(accountId) && enabled,
    })
}
