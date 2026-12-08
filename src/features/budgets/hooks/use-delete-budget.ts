import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteBudget } from '@/features/budgets/api/budgets.api'
import { budgetQueryKeys } from './use-budgets'
import { dashboardQueryKeys } from '@/features/dashboard'

export const useDeleteBudget = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id }: { id: string; month: string }) => deleteBudget(id),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: budgetQueryKeys.list({ month: variables.month }),
                }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.detail(variables.id) }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
        },
    })
}
