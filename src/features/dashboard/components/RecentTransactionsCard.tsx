import { Card, AppLink } from '@/components/ui'
import type { SummaryRecentTransaction } from '@/features/dashboard/types/summary.types'
import { useSelectedMonth } from '@/shared/month'
import { TransactionRow } from '@/features/transactions/components/TransactionRow'

type Props = {
    transactions: SummaryRecentTransaction[]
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

export const RecentTransactionsCard = ({ transactions, sectionColorsById = {}, onEdit }: Props) => {
    const { month } = useSelectedMonth()

    return (
        <Card
            title={
                <span className="block text-left text-lg font-semibold">Recent transactions</span>
            }
            className="border border-border/60 shadow-sm"
        >
            {transactions.length === 0 ? (
                <div className="text-sm text-muted-foreground">No recent transactions.</div>
            ) : (
                <ul aria-label="Recent transactions" className="space-y-4">
                    {transactions.map((t) => (
                        <li key={t.id}>
                            <TransactionRow
                                type={t.type}
                                amount={t.amount}
                                date={t.date}
                                description={
                                    t.merchant ??
                                    t.note ??
                                    (t.type === 'TRANSFER'
                                        ? 'Transfer'
                                        : t.type === 'ADJUSTMENT'
                                          ? 'Adjustment'
                                          : 'No description')
                                }
                                secondaryText={getSecondaryText(t)}
                                categoryIcon={t.category?.icon}
                                sectionColor={
                                    t.category ? sectionColorsById[t.category.sectionId] : undefined
                                }
                                badgeSize="sm"
                                onSelect={() => onEdit(t.id)}
                            />
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-5 text-right">
                <AppLink to={`/transactions?month=${month}`} className="text-sm">
                    View all transactions
                </AppLink>
            </div>
        </Card>
    )
}

export default RecentTransactionsCard
