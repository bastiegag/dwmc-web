import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Activity } from 'lucide-react'

import { QueryState } from '@/components/feedback'
import { Alert, EmptyState } from '@/components/ui'

import { useAuth } from '@/features/auth'
import AccountBreakdownCard from '@/features/dashboard/components/AccountBreakdownCard'
import CategoryBreakdownCard from '@/features/dashboard/components/CategoryBreakdownCard'
import RecentTransactionsCard from '@/features/dashboard/components/RecentTransactionsCard'
import SummaryCards from '@/features/dashboard/components/SummaryCards'
import { useMonthlySummary } from '@/features/dashboard/hooks/use-monthly-summary'
import {
    createTransactionFormValues,
    getRememberedTransactionDate,
    rememberTransactionDate,
    toCreateTransactionPayload,
    toTransactionFormValues,
    toUpdateTransactionPayload,
    TransactionDialog,
    type TransactionFormValues,
    TransactionOptionsState,
    useCreateTransaction,
    useDeleteTransaction,
    useTransaction,
    useTransactionOptions,
    useUpdateTransaction,
} from '@/features/transactions'

import { formatLocalDate } from '@/shared/date'
import { getErrorMessage } from '@/shared/errors'
import { useCurrentMonth } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'

export const DashboardPage = () => {
    const month = useCurrentMonth()
    const [searchParams, setSearchParams] = useSearchParams()
    const { user } = useAuth()
    const summaryQuery = useMonthlySummary({ month, recentLimit: 5 })
    const data = summaryQuery.data
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(null)
    const [activeTransactionId, setActiveTransactionId] = useState<string | null>(null)
    const isDialogOpen = dialogMode !== null
    const summarySectionColorsById = useMemo(() => {
        const colors: Record<string, string> = {}
        for (const { section } of [
            ...(data?.topExpenseCategories ?? []),
            ...(data?.topIncomeCategories ?? []),
        ]) {
            if (section) colors[section.id] = section.color
        }
        return colors
    }, [data?.topExpenseCategories, data?.topIncomeCategories])
    const hasMissingRecentSectionColor =
        data?.recentTransactions.some(
            ({ category }) =>
                category?.sectionId && summarySectionColorsById[category.sectionId] === undefined,
        ) ?? false
    const {
        accountsQuery,
        sectionsQuery,
        sectionColorsById: optionSectionColorsById,
    } = useTransactionOptions({
        accountsEnabled: isDialogOpen,
        sectionsEnabled: isDialogOpen || hasMissingRecentSectionColor,
    })
    const sectionColorsById = useMemo(
        () => ({ ...summarySectionColorsById, ...optionSectionColorsById }),
        [summarySectionColorsById, optionSectionColorsById],
    )
    const createTransaction = useCreateTransaction()
    const updateTransaction = useUpdateTransaction()
    const deleteTransaction = useDeleteTransaction()
    const transactionQuery = useTransaction(activeTransactionId ?? '')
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

    const isEmpty = data?.totals.transactionCount === 0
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
            showLoading={isDialogOpen}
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
                    input: toUpdateTransactionPayload(values),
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

    const handleDelete = async () => {
        if (!transactionQuery.data) {
            throw new Error('Unable to load transaction details. Please retry.')
        }
        await deleteTransaction.mutateAsync(transactionQuery.data.id)
        closeDialog()
    }

    const dialogInitialValues = useMemo<TransactionFormValues | undefined>(() => {
        const transaction = transactionQuery.data
        if (dialogMode === 'edit' && transaction) {
            return toTransactionFormValues(transaction)
        }
        if (dialogMode !== 'create') return undefined

        const lastDate = getRememberedTransactionDate(user?.id, month)
        const today = formatLocalDate()
        let defaultDate = today
        if (lastDate && lastDate.startsWith(month)) {
            defaultDate = lastDate
        }

        return createTransactionFormValues(defaultDate)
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

                {!isDialogOpen && hasMissingRecentSectionColor && sectionsQuery.error ? (
                    <Alert
                        variant={sectionsQuery.data ? 'warning' : 'destructive'}
                        role={sectionsQuery.data ? 'status' : undefined}
                        title={
                            sectionsQuery.data
                                ? 'Category colors could not be refreshed'
                                : 'Could not load category colors'
                        }
                        description={getErrorMessage(
                            sectionsQuery.error,
                            'Unable to load category colors for recent transactions.',
                        )}
                        action={{
                            label: 'Retry categories',
                            disabled: sectionsQuery.isFetching,
                            onClick: () => void sectionsQuery.refetch(),
                        }}
                        className="mb-0"
                    />
                ) : null}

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
                optionsAvailable={{
                    accounts: accountsQuery.data !== undefined,
                    categories: sectionsQuery.data !== undefined,
                }}
                optionsState={transactionOptionsState}
                initialValues={dialogInitialValues}
                isPending={createTransaction.isPending || updateTransaction.isPending}
                isDeletePending={deleteTransaction.isPending}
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
                onDelete={dialogMode === 'edit' ? handleDelete : undefined}
            />
        </>
    )
}

export default DashboardPage
