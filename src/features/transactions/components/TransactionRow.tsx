import { TransactionIconBadge } from './TransactionIconBadge'
import type { TransactionType } from '@/features/transactions/types/transaction.types'
import { formatCurrency } from '@/lib/format-currency'
import { isValidDateOnly } from '@/shared/date'
import {
    formatTransactionDate,
    getTransactionDateKey,
} from '@/features/transactions/utils/transaction-date'

type Props = {
    type: TransactionType
    amount: number
    date: string
    description: string
    secondaryText?: string
    categoryIcon?: string | null
    sectionColor?: string | null
    showDate?: boolean
    badgeSize?: 'sm' | 'md'
    onSelect?: () => void
}

export const TransactionRow = ({
    type,
    amount,
    date,
    description,
    secondaryText,
    categoryIcon,
    sectionColor,
    showDate = true,
    badgeSize = 'md',
    onSelect,
}: Props) => {
    const dateKey = getTransactionDateKey(date)
    const dateTime = isValidDateOnly(dateKey) ? dateKey : undefined

    const content = (
        <span className="flex min-w-0 items-center gap-3">
            <TransactionIconBadge
                type={type}
                categoryIcon={categoryIcon}
                sectionColor={sectionColor}
                size={badgeSize}
            />
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium leading-snug">
                        {description}
                    </span>
                    <span className="block break-words text-xs text-muted-foreground">
                        <span className="font-semibold tracking-wide">{type}</span>
                        {secondaryText ? (
                            <>
                                <span aria-hidden="true"> · </span>
                                <span>{secondaryText}</span>
                            </>
                        ) : null}
                    </span>
                </span>
                <span className="min-w-0 max-w-[42%] shrink-0 text-right">
                    <span className="block break-all text-sm font-semibold leading-snug tabular-nums">
                        {formatCurrency(amount)}
                    </span>
                    {showDate ? (
                        <time dateTime={dateTime} className="text-xs text-muted-foreground">
                            {formatTransactionDate(date)}
                        </time>
                    ) : null}
                </span>
            </span>
        </span>
    )

    return onSelect ? (
        <button
            type="button"
            className="min-h-11 w-full rounded-md text-left transition-colors hover:bg-accent/50 active:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onClick={onSelect}
        >
            {content}
        </button>
    ) : (
        content
    )
}
