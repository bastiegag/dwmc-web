import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { QueryState } from '@/components/feedback'
import SummaryCards from '@/features/dashboard/components/SummaryCards'
import CategoryBreakdownCard from '@/features/dashboard/components/CategoryBreakdownCard'
import AccountBreakdownCard from '@/features/dashboard/components/AccountBreakdownCard'
import RecentTransactionsCard from '@/features/dashboard/components/RecentTransactionsCard'
import { Activity } from 'lucide-react'
import { Alert, EmptyState } from '@/components/ui'
import { useMonthlySummary } from '@/features/dashboard/hooks/use-monthly-summary'
import { useCurrentMonth } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'
import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'
import {
    TransactionDialog,
    TransactionOptionsState,
    toCreateTransactionPayload,
    useCreateTransaction,
    useDeleteTransaction,
    useTransaction,
    useUpdateTransaction,
    type TransactionFormValues,
    getRememberedTransactionDate,
    rememberTransactionDate,
} from '@/features/transactions'
import { useAuth } from '@/features/auth'
import { getErrorMessage } from '@/shared/errors'
import { formatLocalDate } from '@/shared/date'

export const DashboardPage = () => {
    const month = useCurrentMonth()
    const [searchParams, setSearchParams] = useSearchParams()
    const { user } = useAuth()
    const summaryQuery = useMonthlySummary({ month, recentLimit: 5 })
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(null)
    const [activeTransactionId, setActiveTransactionId] = useState<string | null>(null)
    const accountsQuery = useAccounts({ includeArchived: Boolean(activeTransactionId) })
    const sectionsQuery = useSections({ includeArchived: Boolean(activeTransactionId) })
    const createTransaction = useCreateTransaction()
    const updateTransaction = useUpdateTransaction()
    const deleteTransaction = useDeleteTransaction()
    const transactionQuery = useTransaction(activeTransactionId ?? '')
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )

    const [formError, setFormError] = useState<string | null>(null)

    useEffect(() => {
        if (!searchParams.has('month')) return

        const canonicalSearchParams = new URLSearchParams(searchParams)
        canonicalSearchParams.delete('month')
        setSearchParams(canonicalSearchParams, { replace: true })
    }, [searchParams, setSearchParams])

    const openCreate = () => {
        setActiveTransactionId(null)
        setFormError(null)
        setDialogMode('create')
    }

    const openEdit = (transactionId: string) => {
        setActiveTransactionId(transactionId)
        setFormError(null)
        setDialogMode('edit')
    }

    usePrimaryAction({
        label: 'Add transaction',
        onClick: openCreate,
    })

    const data = summaryQuery.data
    const isEmpty = data?.totals.transactionCount === 0
    const isDialogOpen = dialogMode !== null
    const transactionOptionsState = (
        <TransactionOptionsState
            accounts={{
                hasData: accountsQuery.data !== undefined,
                isLoading: accountsQuery.isLoading,
                isFetching: accountsQuery.isFetching,
                error: accountsQuery.error,
                onRetry: () => void accountsQuery.refetch(),
            }}
            categories={{
                hasData: sectionsQuery.data !== undefined,
                isLoading: sectionsQuery.isLoading,
                isFetching: sectionsQuery.isFetching,
                error: sectionsQuery.error,
                onRetry: () => void sectionsQuery.refetch(),
            }}
            showLoading={dialogMode === 'create'}
        />
    )

    const closeDialog = () => {
        setDialogMode(null)
        setActiveTransactionId(null)
        setFormError(null)
    }

    const handleSubmit = async (values: TransactionFormValues) => {
        try {
            if (dialogMode === 'edit') {
                if (!transactionQuery.data) {
                    setFormError('Unable to load transaction details. Please retry.')
                    return
                }
                await updateTransaction.mutateAsync({
                    id: transactionQuery.data.id,
                    input: values,
                })
            } else if (dialogMode === 'create') {
                await createTransaction.mutateAsync(toCreateTransactionPayload(values))
                rememberTransactionDate(user?.id, month, values.date)
            }
            closeDialog()
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save transaction.'))
        }
    }

    const handleArchive = async () => {
        if (!transactionQuery.data) {
            throw new Error('Unable to load transaction details. Please retry.')
        }
        await deleteTransaction.mutateAsync(transactionQuery.data.id)
        closeDialog()
    }

    const dialogInitialValues = useMemo<TransactionFormValues | undefined>(() => {
        const transaction = transactionQuery.data
        if (dialogMode === 'edit' && transaction) {
            return {
                type: transaction.type,
                amount: transaction.amount,
                date: transaction.date.slice(0, 10),
                accountId: transaction.accountId ?? null,
                fromAccountId: transaction.fromAccountId ?? null,
                toAccountId: transaction.toAccountId ?? null,
                categoryId: transaction.categoryId ?? null,
                merchant: transaction.merchant ?? null,
                note: transaction.note ?? null,
            }
        }
        if (dialogMode !== 'create') return undefined

        const lastDate = getRememberedTransactionDate(user?.id, month)
        const today = formatLocalDate()
        let defaultDate = today
        if (lastDate && lastDate.startsWith(month)) {
            defaultDate = lastDate
        }

        return {
            type: 'EXPENSE',
            amount: 0,
            date: defaultDate,
            accountId: null,
            fromAccountId: null,
            toAccountId: null,
            categoryId: null,
            merchant: null,
            note: null,
        }
    }, [dialogMode, month, transactionQuery.data, user?.id])

    return (
        <>
            <section className="space-y-6" aria-labelledby="dashboard-heading">
                <h1 id="dashboard-heading" className="sr-only">
                    Dashboard
                </h1>
                <QueryState
                    isLoading={summaryQuery.isLoading}
                    isError={summaryQuery.isError && !data}
                    loadingLabel="Loading summary"
                    errorTitle="Could not load summary"
                    errorMessage={getErrorMessage(summaryQuery.error, '')}
                    fallbackErrorMessage="Please refresh and try again."
                    onRetry={() => void summaryQuery.refetch()}
                />

                {summaryQuery.isError && data ? (
                    <Alert
                        variant="destructive"
                        role="status"
                        title="Summary refresh failed"
                        description={
                            getErrorMessage(summaryQuery.error, '') ||
                            'Please try again in a moment.'
                        }
                        action={{
                            label: 'Retry',
                            disabled: summaryQuery.isFetching,
                            onClick: () => void summaryQuery.refetch(),
                        }}
                        className="mb-0"
                    />
                ) : null}

                {!isDialogOpen ? transactionOptionsState : null}

                {!summaryQuery.isLoading && data && isEmpty ? (
                    <EmptyState
                        icon={Activity}
                        title="No activity this month"
                        description="Add a transaction to see your dashboard summary."
                    />
                ) : null}

                {!summaryQuery.isLoading && data && !isEmpty ? (
                    <div className="space-y-6">
                        <SummaryCards totals={data.totals} />

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <div className="lg:col-span-2">
                                <CategoryBreakdownCard
                                    title="Top expense categories"
                                    items={data.topExpenseCategories}
                                />
                            </div>
                            <div>
                                <AccountBreakdownCard items={data.accountBreakdown} />
                            </div>
                        </div>

                        <RecentTransactionsCard
                            transactions={data.recentTransactions}
                            sectionColorsById={sectionColorsById}
                            month={month}
                            onEdit={openEdit}
                        />
                    </div>
                ) : null}
            </section>
            <TransactionDialog
                open={isDialogOpen}
                mode={dialogMode === 'edit' ? 'edit' : 'create'}
                accounts={accountsQuery.data ?? []}
                sections={sectionsQuery.data ?? []}
                optionsState={transactionOptionsState}
                initialValues={dialogInitialValues}
                isPending={createTransaction.isPending || updateTransaction.isPending}
                isArchivePending={deleteTransaction.isPending}
                errorMessage={formError}
                detailsLoading={dialogMode === 'edit' && transactionQuery.isLoading}
                detailsError={
                    dialogMode === 'edit' && transactionQuery.isError && !transactionQuery.data
                        ? getErrorMessage(transactionQuery.error, '')
                        : null
                }
                onRetryDetails={() => void transactionQuery.refetch()}
                onOpenChange={(open) => {
                    if (!open) closeDialog()
                }}
                onSubmit={handleSubmit}
                onArchive={dialogMode === 'edit' ? handleArchive : undefined}
            />
        </>
    )
}

export default DashboardPage
