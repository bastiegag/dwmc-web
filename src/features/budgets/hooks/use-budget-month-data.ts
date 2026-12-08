import { useMemo } from 'react'
import { useBudgets } from '@/features/budgets/hooks/use-budgets'
import { useBudgetSections } from '@/features/budgets/hooks/use-budget-sections'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSection } from '@/features/budgets/types/budget.types'

const EMPTY_BUDGETS: Budget[] = []
const EMPTY_SECTIONS: BudgetSection[] = []

export const useBudgetMonthData = (month: string) => {
    const budgetsQuery = useBudgets({ month, includeArchived: true })
    const budgetSectionsQuery = useBudgetSections(month)
    const budgets = budgetsQuery.data ?? EMPTY_BUDGETS
    const budgetSections = budgetSectionsQuery.data ?? EMPTY_SECTIONS
    const activeBudgets = useMemo(() => budgets.filter((budget) => !budget.isArchived), [budgets])
    const groupedSections = useMemo(
        () => groupBudgetsBySection(activeBudgets, budgetSections),
        [activeBudgets, budgetSections],
    )
    const remainingSections = useMemo(
        () => groupedSections.filter((section) => section.budgets.length > 0),
        [groupedSections],
    )
    const hasBudgetsData = budgetsQuery.data !== undefined
    const hasBudgetSectionsData = budgetSectionsQuery.data !== undefined

    return {
        month,
        budgetsQuery,
        budgetSectionsQuery,
        budgets,
        activeBudgets,
        budgetSections,
        groupedSections,
        remainingSections,
        hasBudgetsData,
        hasBudgetSectionsData,
        hasPlanData: hasBudgetsData && (hasBudgetSectionsData || activeBudgets.length > 0),
        hasNoBudgets: hasBudgetsData && hasBudgetSectionsData && activeBudgets.length === 0,
    }
}

export type BudgetMonthData = ReturnType<typeof useBudgetMonthData>
