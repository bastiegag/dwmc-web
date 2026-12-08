import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCategory } from '@/features/categories/api'
import { categoryQueryKeys, sectionQueryKeys } from './use-sections'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions'
import { budgetQueryKeys } from '@/features/budgets'

export const useDeleteCategory = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => deleteCategory(id),
        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: categoryQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: sectionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({ queryKey: categoryQueryKeys.detail(id), exact: true })
        },
    })
}
