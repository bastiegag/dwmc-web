import { ArrowLeftRight, SlidersHorizontal, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getFinanceIconOption, isFinanceIconName } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'
import type { TransactionType } from '@/features/transactions/types/transaction.types'

type Props = {
    type: TransactionType
    categoryIcon?: string | null
    sectionColor?: string | null
    size?: 'sm' | 'md'
}

export const TransactionIconBadge = ({ type, categoryIcon, sectionColor, size = 'md' }: Props) => {
    const categoryIconOption =
        (type === 'INCOME' || type === 'EXPENSE') && isFinanceIconName(categoryIcon)
            ? getFinanceIconOption(categoryIcon)
            : undefined

    const Icon =
        type === 'TRANSFER'
            ? ArrowLeftRight
            : type === 'ADJUSTMENT'
              ? SlidersHorizontal
              : (categoryIconOption?.Component ?? Wallet)
    const color =
        type === 'TRANSFER'
            ? 'info'
            : type === 'ADJUSTMENT'
              ? 'warning'
              : categoryIconOption && isSemanticColor(sectionColor)
                ? sectionColor
                : null
    const colorClassName = color ? getSemanticColorClassName(color) : undefined

    return (
        <span
            role="img"
            aria-label={`${type.toLowerCase()} transaction`}
            className={cn(
                'grid shrink-0 place-items-center rounded-full',
                size === 'sm' ? 'size-10' : 'size-11',
                colorClassName ?? 'bg-muted',
                !color && 'text-foreground',
            )}
            style={color ? { color: `var(--${color}-foreground)` } : undefined}
        >
            <Icon className={size === 'sm' ? 'size-4' : 'size-5'} aria-hidden="true" />
        </span>
    )
}
