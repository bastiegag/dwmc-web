import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createAccountBalanceAdjustment } from '@/features/accounts/api/accounts.api'
import type {
    Account,
    CreateAccountBalanceAdjustmentPayload,
} from '@/features/accounts/types/account.types'
import { dashboardQueryKeys } from '@/features/dashboard'
import { accountQueryKeys } from './use-accounts'

export const useCreateAccountBalanceAdjustment = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: CreateAccountBalanceAdjustmentPayload }) =>
            createAccountBalanceAdjustment(id, input),
        retry: false,
        onSuccess: async (result, { id }) => {
            queryClient.setQueriesData<Account[]>(
                { queryKey: accountQueryKeys.lists() },
                (accounts) =>
                    accounts?.map((account) =>
                        account.id === id
                            ? { ...account, currentBalance: result.currentBalance }
                            : account,
                    ),
            )
            queryClient.setQueryData<Account>(accountQueryKeys.detail(id), (account) =>
                account ? { ...account, currentBalance: result.currentBalance } : undefined,
            )

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.detail(id) }),
                queryClient.invalidateQueries({
                    queryKey: accountQueryKeys.balanceAdjustmentHistory(id),
                }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
        },
    })
}
