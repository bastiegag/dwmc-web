import { TransactionRow } from './TransactionRow'
import type { Transaction } from '@/features/transactions/types/transaction.types'

type TransactionItemProps = {
    transaction: Transaction
    onEdit: (transaction: Transaction) => void
    sectionColor?: string | null
    showDate?: boolean
}

export const TransactionItem = ({
    transaction,
    onEdit,
    sectionColor,
    showDate = true,
}: TransactionItemProps) => {
    const { type } = transaction
    const accountLabel =
        transaction.account?.name ?? (transaction.accountId ? 'Account unavailable' : 'No account')
    const categoryLabel =
        transaction.category?.name ??
        (transaction.categoryId ? 'Category unavailable' : 'Uncategorized')
    const secondaryText =
        type === 'TRANSFER'
            ? `${transaction.fromAccount?.name ?? 'From'} → ${transaction.toAccount?.name ?? 'To'}`
            : type === 'ADJUSTMENT'
              ? accountLabel
              : `${categoryLabel} · ${accountLabel}`
    const description =
        transaction.merchant ??
        transaction.note ??
        (type === 'TRANSFER' ? 'Transfer' : type === 'ADJUSTMENT' ? 'Adjustment' : 'No description')

    return (
        <TransactionRow
            type={type}
            amount={transaction.amount}
            date={transaction.date}
            description={description}
            secondaryText={secondaryText}
            categoryIcon={transaction.category?.icon}
            sectionColor={sectionColor}
            showDate={showDate}
            onSelect={() => onEdit(transaction)}
        />
    )
}

export default TransactionItem
