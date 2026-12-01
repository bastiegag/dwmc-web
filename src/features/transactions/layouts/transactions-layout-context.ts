import { useOutletContext } from 'react-router-dom'
import type { Period } from '@/shared/period'
import type {
    Transaction,
    TransactionFilterValues,
} from '@/features/transactions/types/transaction.types'

export type TransactionCountReport = {
    total?: number
    isLoading: boolean
    isError: boolean
    retry: () => void
}

export type TransactionsLayoutContext = {
    period: Period
    filters: TransactionFilterValues
    selectionKey: string
    transactionSearch: string
    sectionColorsById: Readonly<Record<string, string>>
    commitSelection: (period: Period, filters: TransactionFilterValues) => void
    reportCount: (selectionKey: string, report: TransactionCountReport) => void
    openEdit: (transaction: Transaction) => void
}

export const useTransactionsLayoutContext = () => {
    const context = useOutletContext<TransactionsLayoutContext | undefined>()
    if (!context) {
        throw new Error('Transaction pages must be rendered inside TransactionsLayout.')
    }
    return context
}
