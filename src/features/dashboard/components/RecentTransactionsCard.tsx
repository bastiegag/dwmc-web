import { memo } from 'react'
import { Card, AppLink } from '@/components/ui'
import type { SummaryRecentTransaction } from '@/features/dashboard/types/summary.types'
import { TransactionRow } from '@/features/transactions/components/TransactionRow'

type Props = {
    transactions: SummaryRecentTransaction[]
    month: string
    sectionColorsById?: Readonly<Record<string, string>>
    onEdit: (transactionId: string) => void
}

const getSecondaryText = (transaction: SummaryRecentTransaction): string => {
    if (transaction.type === 'TRANSFER') return 'Transfer'
    if (transaction.type === 'ADJUSTMENT') {
        return (
            transaction.account?.name ??
            (transaction.accountId ? 'Account unavailable' : 'Adjustment')
        )
    }

    const category =
        transaction.category?.name ??
        (transaction.categoryId ? 'Category unavailable' : 'Uncategorized')
    return transaction.account?.name ? `${category} · ${transaction.account.name}` : category
}

type RecentTransactionItemProps = {
    transaction: SummaryRecentTransaction
    sectionColorsById: Readonly<Record<string, string>>
    onEdit: (transactionId: string) => void
}

const RecentTransactionItem = memo(function RecentTransactionItem({
    transaction,
    sectionColorsById,
    onEdit,
}: RecentTransactionItemProps) {
    const description =
        transaction.merchant ??
        transaction.note ??
        (transaction.type === 'TRANSFER'
            ? 'Transfer'
            : transaction.type === 'ADJUSTMENT'
              ? 'Adjustment'
              : 'No description')

    return (
        <li>
            <TransactionRow
                type={transaction.type}
                amount={transaction.amount}
                date={transaction.date}
                description={description}
                secondaryText={getSecondaryText(transaction)}
                categoryIcon={transaction.category?.icon}
                sectionColor={
                    transaction.category
                        ? sectionColorsById[transaction.category.sectionId]
                        : undefined
                }
                badgeSize="sm"
                onSelect={() => onEdit(transaction.id)}
            />
        </li>
    )
})

export const RecentTransactionsCard = ({
    transactions,
    month,
    sectionColorsById = {},
    onEdit,
}: Props) => {
    return (
        <Card title="Recent transactions">
            {transactions.length === 0 ? (
                <div className="text-sm text-muted-foreground">No recent transactions.</div>
            ) : (
                <ul aria-label="Recent transactions" className="space-y-4">
                    {transactions.map((transaction) => (
                        <RecentTransactionItem
                            key={transaction.id}
                            transaction={transaction}
                            sectionColorsById={sectionColorsById}
                            onEdit={onEdit}
                        />
                    ))}
                </ul>
            )}

            <div className="mt-5 text-right">
                <AppLink to={`/transactions/list?month=${month}`} className="text-sm">
                    View all transactions
                </AppLink>
            </div>
        </Card>
    )
}

export default RecentTransactionsCard
