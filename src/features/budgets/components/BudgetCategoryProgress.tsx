import { Tag } from 'lucide-react'
import type { Budget } from '@/features/budgets/types/budget.types'
import { formatCurrency } from '@/lib/format-currency'
import { getFinanceIconOption } from '@/shared/finance-icons'
import { isSemanticColor } from '@/shared/semantic-colors'

type BudgetCategoryProgressProps = {
    budget: Budget
    sectionColor: string
    onSelect: (budget: Budget) => void
}

const ringCircumference = 2 * Math.PI * 28
const percentFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const BudgetCategoryProgress = ({
    budget,
    sectionColor,
    onSelect,
}: BudgetCategoryProgressProps) => {
    const Icon = getFinanceIconOption(budget.category.icon)?.Component ?? Tag
    const isOverBudget = budget.isOverBudget || budget.remaining < 0
    const hasUsagePercent = budget.amount > 0 && Number.isFinite(budget.progress)
    const usagePercent = hasUsagePercent ? Math.max(0, budget.progress) : null
    const visualProgress =
        usagePercent === null
            ? budget.amount === 0 && budget.spent > 0
                ? 100
                : 0
            : Math.min(usagePercent, 100)
    const overBudgetAmount = Math.abs(budget.remaining)
    const usageDescription =
        usagePercent === null
            ? isOverBudget
                ? `Over budget by ${formatCurrency(overBudgetAmount)}. Percentage unavailable because the planned budget is zero.`
                : 'No planned spending; percentage unavailable.'
            : `${percentFormatter.format(usagePercent)}% used${isOverBudget ? `. Over budget by ${formatCurrency(overBudgetAmount)}.` : visualProgress === 100 ? '. Budget fully used.' : ''}${usagePercent > 100 ? ' The visual ring is capped at 100%.' : ''}`
    const ringColor = isOverBudget
        ? 'var(--destructive-border)'
        : isSemanticColor(sectionColor)
          ? `var(--${sectionColor})`
          : 'var(--primary)'
    const dashOffset = ringCircumference * (1 - visualProgress / 100)

    return (
        <li className="min-w-0">
            <button
                type="button"
                onClick={() => onSelect(budget)}
                className="flex min-h-36 w-full min-w-0 flex-col items-center justify-start gap-2 rounded-md px-1 py-2 text-center transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
            >
                <span
                    role="progressbar"
                    aria-label={`${budget.category.name} budget usage`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={visualProgress}
                    aria-valuetext={usageDescription}
                    className="relative grid size-[4.5rem] shrink-0 place-items-center"
                >
                    <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90">
                        <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke="var(--border)"
                            strokeWidth="4"
                        />
                        <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke={ringColor}
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={dashOffset}
                        />
                    </svg>
                    <Icon
                        className={`size-5 ${isOverBudget ? 'text-destructive-border' : ''}`}
                        aria-hidden="true"
                    />
                </span>
                <span className="w-full min-w-0">
                    <span className="block break-words text-sm font-medium leading-5">
                        {budget.category.name}
                    </span>
                    <span className="mt-1 block break-all text-sm font-semibold tabular-nums">
                        {formatCurrency(budget.remaining)}
                    </span>
                    <span
                        className={`mt-0.5 block text-xs font-medium ${isOverBudget ? 'text-destructive-border' : 'text-muted-foreground'}`}
                    >
                        {isOverBudget ? 'Over budget' : 'Remaining'}
                    </span>
                </span>
            </button>
        </li>
    )
}
