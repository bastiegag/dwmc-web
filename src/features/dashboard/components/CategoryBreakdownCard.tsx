import { memo } from 'react'
import type { CSSProperties } from 'react'
import { Wallet } from 'lucide-react'
import { Card } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import { getFinanceIconOption, isFinanceIconName } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'
import type { SummaryCategoryBreakdown } from '@/features/dashboard/types/summary.types'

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

const CategoryBreakdownItem = memo(function CategoryBreakdownItem({
    name,
    icon,
    total,
    transactionCount,
    percentage,
    sectionColor,
}: CategoryBreakdownItemProps) {
    const iconOption = isFinanceIconName(icon) ? getFinanceIconOption(icon) : undefined
    const validSectionColor = iconOption && isSemanticColor(sectionColor) ? sectionColor : null
    const iconClassName = validSectionColor
        ? (getSemanticColorClassName(validSectionColor) ?? 'bg-muted')
        : 'bg-muted'
    const percentageAvailable = Number.isFinite(percentage)
    const progress = percentageAvailable ? Math.min(100, Math.max(0, percentage)) : 0
    const ringStyle: CSSProperties & {
        '--progress': string
        '--progress-color': string
    } = {
        '--progress': `${progress}%`,
        '--progress-color': validSectionColor
            ? `var(--${validSectionColor})`
            : 'var(--muted-foreground)',
        background: 'conic-gradient(var(--progress-color) var(--progress), var(--muted) 0deg)',
    }
    const Icon = iconOption?.Component ?? Wallet

    return (
        <li className="flex min-w-0 flex-col items-center gap-2">
            <div
                role="progressbar"
                aria-label={`${name} share of expenses`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-valuetext={
                    percentageAvailable
                        ? `${percentage}% of monthly expenses`
                        : 'Percentage unavailable'
                }
                className="relative grid size-[4.5rem] shrink-0 place-items-center rounded-full sm:size-20"
                style={ringStyle}
            >
                <span aria-hidden="true" className="absolute inset-[3px] rounded-full bg-card" />
                <span
                    aria-hidden="true"
                    className={`relative grid size-11 place-items-center rounded-full sm:size-12 ${iconClassName}`}
                    style={
                        validSectionColor
                            ? { color: `var(--${validSectionColor}-foreground)` }
                            : undefined
                    }
                >
                    <Icon className="size-5" aria-hidden="true" />
                </span>
            </div>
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
})

export const CategoryBreakdownCard = memo(function CategoryBreakdownCard({ title, items }: Props) {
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
})

export default CategoryBreakdownCard
