import { useMemo, useState, useCallback } from 'react'
import { Alert, Button } from '@/components/ui'
import { QueryState } from '@/components/feedback'
import {
    useTransactions,
    useCreateTransaction,
    useUpdateTransaction,
    useDeleteTransaction,
} from '@/features/transactions/hooks'
import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'
import TransactionList from '@/features/transactions/components/TransactionList'
import TransactionDialog from '@/features/transactions/components/TransactionDialog'
import TransactionFilterDialog from '@/features/transactions/components/TransactionFilterDialog'
import { TransactionOptionsState } from '@/features/transactions/components/TransactionOptionsState'
import EmptyTransactionsState from '@/features/transactions/components/EmptyTransactionsState'
import { PaginationControls } from '@/features/transactions/components/PaginationControls'
import type {
    Transaction,
    TransactionFilterValues,
} from '@/features/transactions/types/transaction.types'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import { usePrimaryAction } from '@/shared/primary-action'
import { PageHeader } from '@/components/layout'
import { useAuth } from '@/features/auth'
import { toCreateTransactionPayload } from '@/features/transactions'
import { formatLocalDate } from '@/shared/date'
import {
    formatPeriodLabel,
    getNextPeriod,
    getPeriodRange,
    getPreviousPeriod,
    PeriodNavigator,
} from '@/shared/period'
import type { Period } from '@/shared/period'
import {
    getRememberedTransactionDateInRange,
    rememberTransactionDate,
} from '@/features/transactions/utils/transaction-date-storage'
import { useTransactionUrlState } from '@/features/transactions/hooks/use-transaction-url-state'
import {
    getTransactionUrlStateKey,
    normalizeTransactionFilterValues,
    toTransactionRequestParams,
} from '@/features/transactions/utils/transaction-url-state'
import { getErrorMessage } from '@/shared/errors'

export const TransactionsPage = () => {
    const { period, filters, commit } = useTransactionUrlState()
    const { user } = useAuth()
    const selectionKey = getTransactionUrlStateKey(period, filters)
    const [paginationState, setPaginationState] = useState({ selectionKey: '', page: 1 })
    const page = paginationState.selectionKey === selectionKey ? paginationState.page : 1

    const [isDialogOpen, setDialogOpen] = useState(false)
    const [isFilterDialogOpen, setFilterDialogOpen] = useState(false)
    const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const accountsQuery = useAccounts({ includeArchived: Boolean(activeTransaction) })
    const sectionsQuery = useSections({ includeArchived: Boolean(activeTransaction) })
    const transactionsQuery = useTransactions(toTransactionRequestParams(period, filters, page))

    const createMutation = useCreateTransaction()
    const updateMutation = useUpdateTransaction()
    const deleteMutation = useDeleteTransaction()

    const openCreate = useCallback(() => {
        setActiveTransaction(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    usePrimaryAction({
        label: 'Add transaction',
        onClick: openCreate,
    })

    const accounts = accountsQuery.data ?? []
    const sections = sectionsQuery.data ?? []
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )

    const transactions = transactionsQuery.data?.data ?? []
    const pagination = transactionsQuery.data?.meta
    const hasTransactionsData = transactionsQuery.data !== undefined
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
            showLoading={isDialogOpen || isFilterDialogOpen}
        />
    )

    const handleCommitSelection = useCallback(
        (nextPeriod: Period, nextFilters: TransactionFilterValues) => {
            const normalizedFilters = normalizeTransactionFilterValues(nextFilters)
            setPaginationState({
                selectionKey: getTransactionUrlStateKey(nextPeriod, normalizedFilters),
                page: 1,
            })
            commit(nextPeriod, normalizedFilters)
        },
        [commit],
    )

    const handlePageChange = (nextPage: number) => {
        setPaginationState({ selectionKey, page: nextPage })
    }

    const openEdit = (t: Transaction) => {
        setActiveTransaction(t)
        setFormError(null)
        setDialogOpen(true)
    }

    const handleSubmit = async (values: TransactionFormValues) => {
        try {
            if (activeTransaction) {
                await updateMutation.mutateAsync({ id: activeTransaction.id, input: values })
            } else {
                await createMutation.mutateAsync(toCreateTransactionPayload(values))
                rememberTransactionDate(user?.id, values.date.slice(0, 7), values.date)
            }

            setDialogOpen(false)
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save transaction. Please try again.'))
        }
    }

    const handleArchive = () => {
        if (!activeTransaction) return
        return deleteMutation.mutateAsync(activeTransaction.id)
    }

    const dialogInitialValues = useMemo<TransactionFormValues | undefined>(() => {
        if (activeTransaction) {
            return {
                type: activeTransaction.type,
                amount: activeTransaction.amount,
                date: activeTransaction.date.slice(0, 10),
                accountId: activeTransaction.accountId ?? null,
                fromAccountId: activeTransaction.fromAccountId ?? null,
                toAccountId: activeTransaction.toAccountId ?? null,
                categoryId: activeTransaction.categoryId ?? null,
                merchant: activeTransaction.merchant ?? null,
                note: activeTransaction.note ?? null,
            }
        }
        // Default date logic for new transactions
        const { startDate, endDate } = getPeriodRange(period)
        const lastDate = getRememberedTransactionDateInRange(user?.id, startDate, endDate)
        const today = formatLocalDate()
        const isTodayInPeriod = today >= startDate && today <= endDate
        const defaultDate = lastDate ?? (isTodayInPeriod ? today : startDate)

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
    }, [activeTransaction, period, user?.id])

    const handleDialogOpenChange = useCallback(
        (open: boolean) => {
            if (!open) {
                setDialogOpen(false)
                setActiveTransaction(null)
                setFormError(null)
            }
        },
        [setDialogOpen, setActiveTransaction, setFormError],
    )

    const previousPeriod = getPreviousPeriod(period)
    const nextPeriod = getNextPeriod(period)
    const transactionTotal = transactionsQuery.data?.meta?.total
    const showTransactionTotal =
        typeof transactionTotal === 'number' &&
        !transactionsQuery.isFetching &&
        !transactionsQuery.isError
    const transactionCountLabel =
        showTransactionTotal && transactionTotal !== undefined
            ? `${transactionTotal} ${transactionTotal === 1 ? 'transaction' : 'transactions'}`
            : undefined

    return (
        <section className="space-y-6" aria-labelledby="transactions-heading">
            <PageHeader
                id="transactions-heading"
                title="Transactions"
                description="Log and manage your transactions"
                actions={
                    <Button className="hidden lg:inline-flex" onClick={openCreate}>
                        Add transaction
                    </Button>
                }
            />

            <PeriodNavigator
                label={formatPeriodLabel(period)}
                subtitle={transactionCountLabel}
                isSubtitleLoading={
                    (transactionsQuery.isLoading || transactionsQuery.isFetching) &&
                    !transactionsQuery.isError
                }
                onPrevious={
                    previousPeriod
                        ? () => handleCommitSelection(previousPeriod, filters)
                        : undefined
                }
                onNext={nextPeriod ? () => handleCommitSelection(nextPeriod, filters) : undefined}
                onPeriodClick={() => setFilterDialogOpen(true)}
                previousDisabled={!previousPeriod}
                nextDisabled={!nextPeriod}
            />

            {!isDialogOpen && !isFilterDialogOpen ? transactionOptionsState : null}

            <QueryState
                isLoading={transactionsQuery.isLoading && !hasTransactionsData}
                isError={transactionsQuery.isError && !hasTransactionsData}
                loadingLabel="Loading transactions"
                errorTitle="Could not load transactions"
                errorMessage={getErrorMessage(transactionsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again in a moment."
                onRetry={() => {
                    void transactionsQuery.refetch()
                }}
            />

            {transactionsQuery.isError && hasTransactionsData ? (
                <Alert
                    variant="destructive"
                    role="status"
                    title="Transaction list refresh failed"
                    description={
                        getErrorMessage(transactionsQuery.error, '') ||
                        'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: transactionsQuery.isFetching,
                        onClick: () => void transactionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {hasTransactionsData && transactions.length === 0 ? <EmptyTransactionsState /> : null}

            {hasTransactionsData && transactions.length > 0 ? (
                <TransactionList
                    transactions={transactions}
                    onEdit={openEdit}
                    sectionColorsById={sectionColorsById}
                />
            ) : null}

            {hasTransactionsData && pagination ? (
                <PaginationControls
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    total={pagination.total}
                    onPageChange={handlePageChange}
                />
            ) : null}

            <TransactionFilterDialog
                open={isFilterDialogOpen}
                period={period}
                filters={filters}
                accounts={accounts}
                sections={sections}
                optionsState={transactionOptionsState}
                onOpenChange={setFilterDialogOpen}
                onApply={handleCommitSelection}
            />

            <TransactionDialog
                open={isDialogOpen}
                mode={activeTransaction ? 'edit' : 'create'}
                accounts={accounts}
                sections={sections}
                optionsState={transactionOptionsState}
                initialValues={dialogInitialValues}
                isPending={createMutation.isPending || updateMutation.isPending}
                isArchivePending={deleteMutation.isPending}
                errorMessage={formError}
                onOpenChange={handleDialogOpenChange}
                onSubmit={handleSubmit}
                onArchive={activeTransaction ? handleArchive : undefined}
            />
        </section>
    )
}

export default TransactionsPage
