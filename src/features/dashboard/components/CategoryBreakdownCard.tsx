import { FinanceSelectionBadge } from '@/components/form'
import { Card, CircularProgress } from '@/components/ui'

import type { SummaryCategoryBreakdown } from '@/features/dashboard/types/summary.types'

import { formatCurrency } from '@/lib/format-currency'
import { isSemanticColor } from '@/shared/semantic-colors'

type Props = {
    title: string
    items: SummaryCategoryBreakdown[]
}

type CategoryBreakdownItemProps = Pick<
    SummaryCategoryBreakdown,
    'name' | 'icon' | 'total' | 'transactionCount' | 'percentage'
> & {
    sectionColor?: string | null
}

const CategoryBreakdownItem = function CategoryBreakdownItem({
    name,
    icon,
    total,
    transactionCount,
    percentage,
    sectionColor,
}: CategoryBreakdownItemProps) {
    const validSectionColor = isSemanticColor(sectionColor) ? sectionColor : undefined
    const indicatorClassName = validSectionColor ? undefined : 'stroke-muted-foreground'

    return (
        <li className="flex min-w-0 flex-col items-center gap-2">
            <CircularProgress
                value={percentage}
                color={validSectionColor ?? 'default'}
                indicatorClassName={indicatorClassName}
                size="md"
                aria-label={`${name} share of expenses`}
                aria-valuetext={
                    Number.isFinite(percentage)
                        ? `${percentage}% of monthly expenses`
                        : 'Percentage unavailable'
                }
            >
                <FinanceSelectionBadge icon={icon} color={validSectionColor} size="progress" />
            </CircularProgress>
            <p className="w-full break-words text-center text-sm font-medium leading-tight">
                {name}
            </p>
            <p className="max-w-full break-all text-center text-sm font-semibold leading-tight tabular-nums">
                {formatCurrency(total)}
            </p>
            <p className="text-center text-xs text-muted-foreground">
                {transactionCount} {transactionCount === 1 ? 'transaction' : 'transactions'}
            </p>
        </li>
    )
}

export const CategoryBreakdownCard = function CategoryBreakdownCard({ title, items }: Props) {
    return (
        <Card title={title}>
            {items.length === 0 ? (
                <div className="text-sm text-muted-foreground">No categories to show.</div>
            ) : (
                <ul className="grid grid-cols-3 gap-x-2 gap-y-6">
                    {items.map((category, index) => (
                        <CategoryBreakdownItem
                            key={category.categoryId ?? `${category.name}-${index}`}
                            name={category.name}
                            icon={category.icon}
                            total={category.total}
                            transactionCount={category.transactionCount}
                            percentage={category.percentage}
                            sectionColor={category.section?.color}
                        />
                    ))}
                </ul>
            )}
        </Card>
    )
}

export default CategoryBreakdownCard
