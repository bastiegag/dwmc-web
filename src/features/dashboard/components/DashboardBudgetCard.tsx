import { CalendarRange } from 'lucide-react'

import { QueryState } from '@/components/feedback'
import { Alert, AppLink, Card, CircularProgress, EmptyState } from '@/components/ui'

import { type Budget, calculateBudgetSummary } from '@/features/budgets'

import { formatCurrency } from '@/lib/format-currency'

type DashboardBudgetCardProps = {
    budgets?: Budget[]
    month: string
    isLoading: boolean
    isError: boolean
    isFetching: boolean
    errorMessage?: string | null
    onRetry: () => void
}

const percentageFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const DashboardBudgetCard = ({
    budgets,
    month,
    isLoading,
    isError,
    isFetching,
    errorMessage,
    onRetry,
}: DashboardBudgetCardProps) => {
    const hasData = budgets !== undefined
    const summary = hasData ? calculateBudgetSummary(budgets) : null
    const overBudgetNames =
        budgets
            ?.filter((budget) => budget.isOverBudget || budget.remaining < 0)
            .map(({ category }) => category.name) ?? []

    return (
        <Card
            className="min-w-0"
            title="Monthly budget"
            description="Budget remaining is planned spending left, not money available in your accounts."
        >
            {isError && hasData ? (
                <Alert
                    variant="warning"
                    title="Budget data may be out of date"
                    description={errorMessage || 'Please try refreshing this section.'}
                    action={{
                        label: 'Retry budgets',
                        disabled: isFetching,
                        onClick: onRetry,
                    }}
                />
            ) : null}

            <QueryState
                isLoading={isLoading && !hasData}
                isError={isError && !hasData}
                loadingLabel="Loading monthly budget"
                errorTitle="Could not load monthly budget"
                errorMessage={errorMessage}
                fallbackErrorMessage="Please refresh and try again."
                onRetry={onRetry}
                retryLabel="Retry budgets"
            />

            {hasData && budgets.length === 0 ? (
                <EmptyState
                    icon={CalendarRange}
                    title="No monthly budget yet"
                    description="Set up a budget to track planned spending and what remains this month."
                    action={
                        <AppLink to={`/budgets/remaining?month=${month}`}>
                            View budgets for this month
                        </AppLink>
                    }
                    className="py-8"
                />
            ) : null}

            {summary && budgets && budgets.length > 0 ? (
                <div className="space-y-4">
                    <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
                        <BudgetMetric label="Total planned" value={summary.totalPlanned} />
                        <BudgetMetric label="Total spent" value={summary.totalSpent} />
                        <div className="col-span-2 flex min-w-0 items-center justify-between gap-3 rounded-lg bg-muted p-3 sm:col-span-1 sm:flex-col sm:items-center">
                            <div className="min-w-0 text-left sm:text-center">
                                <p className="text-xs font-medium uppercase tracking-wide text-foreground">
                                    Total remaining
                                </p>
                                <p
                                    className={`mt-1 break-all text-lg font-semibold tabular-nums ${summary.totalRemaining < 0 ? 'text-destructive-border' : ''}`}
                                >
                                    {formatCurrency(summary.totalRemaining)}
                                </p>
                            </div>
                            <CircularProgress
                                value={summary.visualProgress}
                                color={summary.isOverallOverBudget ? 'destructive' : 'primary'}
                                size="md"
                                aria-label="Overall budget usage"
                                aria-valuetext={
                                    summary.usagePercent === null
                                        ? summary.totalSpent > 0
                                            ? `Percentage unavailable because total planned spending is zero. ${formatCurrency(summary.totalSpent)} spent.`
                                            : 'No planned spending.'
                                        : `${percentageFormatter.format(summary.usagePercent)}% used.${summary.usagePercent > 100 ? ' The visual progress is capped at 100%.' : ''}`
                                }
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <p className="font-medium">Overall budget usage</p>
                        <p className="tabular-nums">
                            {summary.usagePercent === null
                                ? 'Percentage unavailable'
                                : `${percentageFormatter.format(summary.usagePercent)}%`}
                        </p>
                    </div>

                    {overBudgetNames.length > 0 ? (
                        <Alert
                            variant="warning"
                            title={`${overBudgetNames.length} ${overBudgetNames.length === 1 ? 'category is' : 'categories are'} over budget`}
                            description={
                                <span className="break-words">{overBudgetNames.join(', ')}</span>
                            }
                        />
                    ) : null}

                    <AppLink to={`/budgets/remaining?month=${month}`} className="text-sm">
                        View budget details
                    </AppLink>
                </div>
            ) : null}
        </Card>
    )
}

type BudgetMetricProps = {
    label: string
    value: number
}

const BudgetMetric = ({ label, value }: BudgetMetricProps) => (
    <div className="min-w-0 rounded-lg border border-border p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 break-all text-lg font-semibold tabular-nums">{formatCurrency(value)}</p>
    </div>
)
