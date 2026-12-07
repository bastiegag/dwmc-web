import { ChevronRight, Tag } from 'lucide-react'
import { Progress } from '@/components/ui'
import type { Budget } from '@/features/budgets/types/budget.types'
import { formatCurrency } from '@/lib/format-currency'
import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

type BudgetCategoryItemProps = {
    budget: Budget
    view: 'plan' | 'remaining'
    onEdit: (budget: Budget) => void
}

export const BudgetCategoryItem = ({ budget, view, onEdit }: BudgetCategoryItemProps) => {
    const { category } = budget
    const Icon = getFinanceIconOption(category.icon)?.Component ?? Tag
    const sectionColor = isSemanticColor(category.section.color)
        ? category.section.color
        : undefined
    const amount = view === 'plan' ? budget.amount : budget.remaining
    const amountLabel = view === 'plan' ? 'Planned' : 'Remaining'
    const progress = Number.isFinite(budget.progress) ? budget.progress : 0
    const hasZeroLimitOverage = budget.amount === 0 && budget.isOverBudget
    const progressText = hasZeroLimitOverage
        ? 'Percentage unavailable for a zero budget limit'
        : `${Math.round(progress)}% used`
    const progressValueText = hasZeroLimitOverage
        ? `Over budget by ${formatCurrency(Math.abs(budget.remaining))}. Percentage unavailable because the budget limit is zero.`
        : progress > 100
          ? `${Math.round(progress)}% used. The progress bar is capped at 100%.`
          : progressText
    return (
        <li className="min-w-0 py-1">
            <button
                type="button"
                className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                onClick={() => onEdit(budget)}
            >
                <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full ${sectionColor ? getSemanticColorClassName(sectionColor) : 'bg-muted text-foreground'}`}
                    style={
                        sectionColor ? { color: `var(--${sectionColor}-foreground)` } : undefined
                    }
                    aria-hidden="true"
                >
                    <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium">{category.name}</span>
                    {view === 'remaining' ? (
                        <span className="mt-1 block min-w-0">
                            <span className="block break-words text-xs text-muted-foreground">
                                Spent {formatCurrency(budget.spent)} of{' '}
                                {formatCurrency(budget.amount)}
                            </span>
                            <span className="mt-1 flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
                                <Progress
                                    value={progress}
                                    indicatorClassName={
                                        budget.isOverBudget ? 'bg-destructive' : 'bg-primary'
                                    }
                                    aria-label={`Budget usage for ${category.name}`}
                                    aria-valuetext={progressValueText}
                                    className="w-full min-w-0 flex-1"
                                />
                                <span className="shrink-0 text-xs text-muted-foreground">
                                    {budget.transactionCount}{' '}
                                    {budget.transactionCount === 1 ? 'transaction' : 'transactions'}
                                </span>
                            </span>
                        </span>
                    ) : null}
                </span>
                <span
                    className={`flex min-w-0 max-w-[42%] shrink-0 flex-col items-end rounded-md px-2.5 py-1.5 tabular-nums ${view === 'remaining' && budget.remaining < 0 ? 'bg-destructive-background text-destructive-border' : 'bg-muted text-foreground'}`}
                >
                    <span className="break-all text-sm font-semibold">
                        {formatCurrency(amount)}
                    </span>
                    <span className="text-[0.7rem] text-foreground">{amountLabel}</span>
                </span>
                <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </button>
        </li>
    )
}
