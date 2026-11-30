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

export const CategoryBreakdownCard = ({ title, items }: Props) => {
    return (
        <Card title={<span className="text-sm">{title}</span>}>
            {items.length === 0 ? (
                <div className="text-sm text-muted-foreground">No categories to show.</div>
            ) : (
                <ul className="grid grid-cols-3 gap-x-2 gap-y-6">
                    {items.map((item, index) => {
                        const iconOption = isFinanceIconName(item.icon)
                            ? getFinanceIconOption(item.icon)
                            : undefined
                        const color =
                            iconOption && isSemanticColor(item.section?.color)
                                ? item.section.color
                                : null
                        const iconClassName = color
                            ? (getSemanticColorClassName(color) ?? 'bg-muted')
                            : 'bg-muted'
                        const progress = Number.isFinite(item.percentage)
                            ? Math.min(100, Math.max(0, item.percentage))
                            : 0
                        const ringStyle: CSSProperties & {
                            '--progress': string
                            '--progress-color': string
                        } = {
                            '--progress': `${progress}%`,
                            '--progress-color': color
                                ? `var(--${color})`
                                : 'var(--muted-foreground)',
                            background:
                                'conic-gradient(var(--progress-color) var(--progress), var(--muted) 0deg)',
                        }
                        const Icon = iconOption?.Component ?? Wallet

                        return (
                            <li
                                key={item.categoryId ?? `${item.name}-${index}`}
                                className="flex min-w-0 flex-col items-center gap-2"
                            >
                                <div
                                    role="progressbar"
                                    aria-label={`${item.name} share of expenses`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={progress}
                                    aria-valuetext={
                                        Number.isFinite(item.percentage)
                                            ? `${item.percentage}% of monthly expenses`
                                            : 'Percentage unavailable'
                                    }
                                    className="relative grid size-[4.5rem] shrink-0 place-items-center rounded-full sm:size-20"
                                    style={ringStyle}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-[3px] rounded-full bg-card"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className={`relative grid size-11 place-items-center rounded-full sm:size-12 ${iconClassName}`}
                                        style={
                                            color
                                                ? { color: `var(--${color}-foreground)` }
                                                : undefined
                                        }
                                    >
                                        <Icon className="size-5" aria-hidden="true" />
                                    </span>
                                </div>
                                <p className="w-full break-words text-center text-sm font-medium leading-tight">
                                    {item.name}
                                </p>
                                <p className="max-w-full break-all text-center text-sm font-semibold leading-tight tabular-nums">
                                    {formatCurrency(item.total)}
                                </p>
                                <p className="text-center text-xs text-muted-foreground">
                                    {item.transactionCount}{' '}
                                    {item.transactionCount === 1 ? 'transaction' : 'transactions'}
                                </p>
                            </li>
                        )
                    })}
                </ul>
            )}
        </Card>
    )
}

export default CategoryBreakdownCard
