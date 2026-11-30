import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import {
    Button,
    ConfirmDialog,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui'
import { TransactionRow } from './TransactionRow'
import type { Transaction } from '@/features/transactions/types/transaction.types'

type TransactionItemProps = {
    transaction: Transaction
    onEdit: (t: Transaction) => void
    onArchive: (t: Transaction) => Promise<void> | void
    sectionColor?: string | null
    showDate?: boolean
}

export const TransactionItem = ({
    transaction,
    onEdit,
    onArchive,
    sectionColor,
    showDate = true,
}: TransactionItemProps) => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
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
    const actions = (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="link"
                        size="sm"
                        icon
                        className="size-11 min-h-11 min-w-11 rounded-full"
                        aria-label={`Actions for transaction ${transaction.id}`}
                    >
                        <MoreHorizontal aria-hidden="true" />
                    </Button>
                }
            />
            <DropdownMenuContent positionerProps={{ align: 'end' }}>
                <DropdownMenuItem
                    aria-label={`Edit transaction ${transaction.id}`}
                    onClick={() => onEdit(transaction)}
                >
                    Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                    aria-label={`Archive transaction ${transaction.id}`}
                    onClick={() => setIsConfirmOpen(true)}
                >
                    Archive
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )

    return (
        <>
            <TransactionRow
                type={type}
                amount={transaction.amount}
                date={transaction.date}
                description={description}
                secondaryText={secondaryText}
                categoryIcon={transaction.category?.icon}
                sectionColor={sectionColor}
                showDate={showDate}
                actions={actions}
            />
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title="Archive transaction?"
                description="This will archive this transaction."
                confirmLabel="Archive"
                pendingLabel="Archiving..."
                errorFallback="Unable to archive transaction. Please try again."
                variant="destructive"
                onConfirm={() => onArchive(transaction)}
            />
        </>
    )
}

export default TransactionItem
