import type { ReactNode } from 'react'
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
    actions?: ReactNode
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
    actions,
}: Props) => {
    const dateKey = getTransactionDateKey(date)
    const dateTime = isValidDateOnly(dateKey) ? dateKey : undefined

    return (
        <div className="flex min-w-0 items-center gap-3">
            <TransactionIconBadge
                type={type}
                categoryIcon={categoryIcon}
                sectionColor={sectionColor}
                size={badgeSize}
            />
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium leading-snug">{description}</p>
                    <p className="break-words text-xs text-muted-foreground">
                        <span className="font-semibold tracking-wide">{type}</span>
                        {secondaryText ? (
                            <>
                                <span aria-hidden="true"> · </span>
                                <span>{secondaryText}</span>
                            </>
                        ) : null}
                    </p>
                </div>
                <div className="min-w-0 max-w-[42%] shrink-0 text-right">
                    <p className="break-all text-sm font-semibold leading-snug tabular-nums">
                        {formatCurrency(amount)}
                    </p>
                    {showDate ? (
                        <time dateTime={dateTime} className="text-xs text-muted-foreground">
                            {formatTransactionDate(date)}
                        </time>
                    ) : null}
                </div>
            </div>
            {actions}
        </div>
    )
}
