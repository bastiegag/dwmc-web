import { useBudgets } from '@/features/budgets/hooks/use-budgets'
import { useBudgetSections } from '@/features/budgets/hooks/use-budget-sections'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'
import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSection } from '@/features/budgets/types/budget.types'

const EMPTY_BUDGETS: Budget[] = []
const EMPTY_SECTIONS: BudgetSection[] = []

export const useBudgetMonthData = (month: string) => {
    const budgetsQuery = useBudgets({ month })
    const budgetSectionsQuery = useBudgetSections(month)
    const budgets = budgetsQuery.data ?? EMPTY_BUDGETS
    const budgetSections = budgetSectionsQuery.data ?? EMPTY_SECTIONS
    const groupedSections = groupBudgetsBySection(budgets, budgetSections)
    const remainingSections = groupedSections.filter((section) => section.budgets.length > 0)
    const hasBudgetsData = budgetsQuery.data !== undefined
    const hasBudgetSectionsData = budgetSectionsQuery.data !== undefined

    return {
        month,
        budgetsQuery,
        budgetSectionsQuery,
        budgets,
        budgetSections,
        groupedSections,
        remainingSections,
        hasBudgetsData,
        hasBudgetSectionsData,
        hasPlanData: hasBudgetsData && (hasBudgetSectionsData || budgets.length > 0),
        hasNoBudgets: hasBudgetsData && hasBudgetSectionsData && budgets.length === 0,
    }
}

export type BudgetMonthData = ReturnType<typeof useBudgetMonthData>
