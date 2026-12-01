import { useCallback, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTransactions } from '@/features/transactions/hooks'
import { toTransactionRequestParams } from '@/features/transactions/utils/transaction-url-state'
import { useTransactionsLayoutContext } from '@/features/transactions/layouts/transactions-layout-context'

export const TransactionsOverviewPage = () => {
    const { period, filters, selectionKey, transactionSearch, reportCount } =
        useTransactionsLayoutContext()
    const params = useMemo(
        () => ({
            ...toTransactionRequestParams(period, filters, 1),
            pageSize: 1,
        }),
        [period, filters],
    )
    const transactionsQuery = useTransactions(params)
    const refetchTransactions = transactionsQuery.refetch
    const retry = useCallback(() => void refetchTransactions(), [refetchTransactions])
    const total = transactionsQuery.data?.meta?.total

    useEffect(() => {
        reportCount(selectionKey, {
            total: typeof total === 'number' ? total : undefined,
            isLoading: transactionsQuery.isLoading || transactionsQuery.isFetching,
            isError:
                transactionsQuery.isError ||
                (transactionsQuery.data !== undefined && typeof total !== 'number'),
            retry,
        })
    }, [
        selectionKey,
        reportCount,
        total,
        transactionsQuery.isLoading,
        transactionsQuery.isFetching,
        transactionsQuery.isError,
        transactionsQuery.data,
        retry,
    ])

    return (
        <section className="space-y-3" aria-labelledby="transactions-overview-heading">
            <h2 id="transactions-overview-heading" className="text-lg font-semibold">
                Transaction insights
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">
                Transaction insights and visualizations will be added here.
            </p>
            <Link
                to={{ pathname: '/transactions/list', search: transactionSearch }}
                className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
                Browse transaction history
            </Link>
        </section>
    )
}

export default TransactionsOverviewPage
