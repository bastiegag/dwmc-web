import { Outlet, useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui'
import { QueryState } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { SectionNavigation } from '@/components/layout'
import { useBudgetMonthData } from '@/features/budgets/hooks/use-budget-month-data'
import { useSelectedMonth } from '@/shared/month'
import { getErrorMessage } from '@/shared/errors'

export const BudgetsLayout = () => {
    const location = useLocation()
    const { month } = useSelectedMonth()
    const monthlyData = useBudgetMonthData(month)
    const {
        budgetsQuery,
        budgetSectionsQuery,
        activeBudgets,
        hasBudgetsData,
        hasBudgetSectionsData,
    } = monthlyData
    const navigationItems = [
        { name: 'Plan', to: { pathname: '/budgets', search: location.search } },
        { name: 'Remaining', to: { pathname: '/budgets/remaining', search: location.search } },
    ] as const

    return (
        <section className="space-y-6" aria-labelledby="budgets-heading">
            <PageHeader
                id="budgets-heading"
                title="Budgets"
                description="Plan monthly spending by category and section."
            />

            <SectionNavigation ariaLabel="Budget views" items={navigationItems} />

            <QueryState
                isLoading={budgetsQuery.isLoading && !hasBudgetsData}
                isError={budgetsQuery.isError && !hasBudgetsData}
                loadingLabel="Loading budgets"
                errorTitle="Could not load budgets"
                errorMessage={getErrorMessage(budgetsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again."
                onRetry={() => void budgetsQuery.refetch()}
            />

            <QueryState
                isLoading={
                    hasBudgetsData &&
                    activeBudgets.length === 0 &&
                    budgetSectionsQuery.isLoading &&
                    !hasBudgetSectionsData
                }
                isError={false}
                loadingLabel="Loading budget sections"
                errorTitle="Could not load budget sections"
                fallbackErrorMessage="Please refresh and try again."
            />

            {budgetsQuery.isError && hasBudgetsData ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Budget list refresh failed"
                    description={
                        getErrorMessage(budgetsQuery.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: budgetsQuery.isFetching,
                        onClick: () => void budgetsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {budgetSectionsQuery.isError ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Could not load budget sections"
                    description="Existing budgets remain available using their saved section details."
                    action={{
                        label: 'Retry',
                        disabled: budgetSectionsQuery.isFetching,
                        onClick: () => void budgetSectionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            <Outlet context={monthlyData} />
        </section>
    )
}

export default BudgetsLayout
