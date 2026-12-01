import { useCallback, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui'
import { PageHeader } from '@/components/layout'
import { useAuth } from '@/features/auth'
import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'
import TransactionDialog from '@/features/transactions/components/TransactionDialog'
import TransactionFilterDialog from '@/features/transactions/components/TransactionFilterDialog'
import { TransactionOptionsState } from '@/features/transactions/components/TransactionOptionsState'
import { TransactionsSectionNavigation } from '@/features/transactions/components/TransactionsSectionNavigation'
import {
    useCreateTransaction,
    useDeleteTransaction,
    useUpdateTransaction,
} from '@/features/transactions/hooks'
import { useTransactionUrlState } from '@/features/transactions/hooks/use-transaction-url-state'
import { toCreateTransactionPayload } from '@/features/transactions/utils/to-create-transaction-payload'
import {
    getTransactionNavigationSearch,
    getTransactionUrlStateKey,
    normalizeTransactionFilterValues,
} from '@/features/transactions/utils/transaction-url-state'
import type { Transaction } from '@/features/transactions/types/transaction.types'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import {
    getRememberedTransactionDateInRange,
    rememberTransactionDate,
} from '@/features/transactions/utils/transaction-date-storage'
import { getErrorMessage } from '@/shared/errors'
import { formatLocalDate } from '@/shared/date'
import {
    PeriodNavigator,
    formatPeriodLabel,
    getNextPeriod,
    getPeriodRange,
    getPreviousPeriod,
} from '@/shared/period'
import { usePrimaryAction } from '@/shared/primary-action'
import type {
    TransactionCountReport,
    TransactionsLayoutContext,
} from './transactions-layout-context'

export const TransactionsLayout = () => {
    const location = useLocation()
    const { user } = useAuth()
    const { period, filters, commit } = useTransactionUrlState()
    const selectionKey = getTransactionUrlStateKey(period, filters)
    const [countReport, setCountReport] = useState<{
        selectionKey: string
        report: TransactionCountReport
    } | null>(null)
    const [isDialogOpen, setDialogOpen] = useState(false)
    const [isFilterDialogOpen, setFilterDialogOpen] = useState(false)
    const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const accountsQuery = useAccounts({ includeArchived: Boolean(activeTransaction) })
    const sectionsQuery = useSections({ includeArchived: Boolean(activeTransaction) })
    const createMutation = useCreateTransaction()
    const updateMutation = useUpdateTransaction()
    const deleteMutation = useDeleteTransaction()

    const openCreate = useCallback(() => {
        setActiveTransaction(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    const openEdit = useCallback((transaction: Transaction) => {
        setActiveTransaction(transaction)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    usePrimaryAction({ label: 'Add transaction', onClick: openCreate })

    const accounts = accountsQuery.data ?? []
    const sections = sectionsQuery.data ?? []
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )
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
        (nextPeriod: typeof period, nextFilters: typeof filters) => {
            commit(nextPeriod, normalizeTransactionFilterValues(nextFilters))
        },
        [commit],
    )

    const reportCount = useCallback(
        (reportSelectionKey: string, report: TransactionCountReport) => {
            setCountReport({ selectionKey: reportSelectionKey, report })
        },
        [],
    )

    const transactionSearch = useMemo(
        () => getTransactionNavigationSearch(location.search),
        [location.search],
    )

    const currentCount = countReport?.selectionKey === selectionKey ? countReport.report : undefined
    const countIsLoading = !currentCount || currentCount.isLoading
    const countIsError = Boolean(currentCount?.isError)
    const countSubtitle = countIsError
        ? 'Transaction count unavailable'
        : typeof currentCount?.total === 'number'
          ? `${currentCount.total} ${currentCount.total === 1 ? 'transaction' : 'transactions'}`
          : undefined

    const openDialogChange = useCallback((open: boolean) => {
        if (open) return
        setDialogOpen(false)
        setActiveTransaction(null)
        setFormError(null)
    }, [])

    const handleSubmit = async (values: TransactionFormValues) => {
        try {
            if (activeTransaction) {
                await updateMutation.mutateAsync({ id: activeTransaction.id, input: values })
            } else {
                await createMutation.mutateAsync(toCreateTransactionPayload(values))
                rememberTransactionDate(user?.id, values.date.slice(0, 7), values.date)
            }
            setDialogOpen(false)
        } catch (error) {
            setFormError(getErrorMessage(error, 'Unable to save transaction. Please try again.'))
        }
    }

    const handleArchive = () => {
        if (!activeTransaction) return
        return deleteMutation.mutateAsync(activeTransaction.id)
    }

    const dialogInitialValues = useMemo<TransactionFormValues>(() => {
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

        const { startDate, endDate } = getPeriodRange(period)
        const rememberedDate = getRememberedTransactionDateInRange(user?.id, startDate, endDate)
        const today = formatLocalDate()
        const date = rememberedDate ?? (today >= startDate && today <= endDate ? today : startDate)

        return {
            type: 'EXPENSE',
            amount: 0,
            date,
            accountId: null,
            fromAccountId: null,
            toAccountId: null,
            categoryId: null,
            merchant: null,
            note: null,
        }
    }, [activeTransaction, period, user?.id])

    const context = useMemo<TransactionsLayoutContext>(
        () => ({
            period,
            filters,
            selectionKey,
            transactionSearch,
            sectionColorsById,
            commitSelection: handleCommitSelection,
            reportCount,
            openEdit,
        }),
        [
            period,
            filters,
            selectionKey,
            transactionSearch,
            sectionColorsById,
            handleCommitSelection,
            reportCount,
            openEdit,
        ],
    )

    const previousPeriod = getPreviousPeriod(period)
    const nextPeriod = getNextPeriod(period)

    return (
        <section className="space-y-6" aria-labelledby="transactions-heading">
            <PageHeader
                id="transactions-heading"
                title="Transactions"
                description="Explore and manage your transactions"
                actions={
                    <Button className="hidden lg:inline-flex" onClick={openCreate}>
                        Add transaction
                    </Button>
                }
            />

            <div className="space-y-2">
                <PeriodNavigator
                    label={formatPeriodLabel(period)}
                    subtitle={countSubtitle}
                    isSubtitleLoading={countIsLoading && !countIsError}
                    onPrevious={
                        previousPeriod
                            ? () => handleCommitSelection(previousPeriod, filters)
                            : undefined
                    }
                    onNext={
                        nextPeriod ? () => handleCommitSelection(nextPeriod, filters) : undefined
                    }
                    onPeriodClick={() => setFilterDialogOpen(true)}
                    previousDisabled={!previousPeriod}
                    nextDisabled={!nextPeriod}
                />
                {countIsError && currentCount ? (
                    <div className="flex justify-center">
                        <Button type="button" variant="link" size="sm" onClick={currentCount.retry}>
                            Retry transaction count
                        </Button>
                    </div>
                ) : null}
            </div>

            {!isDialogOpen && !isFilterDialogOpen ? transactionOptionsState : null}
            <TransactionsSectionNavigation search={transactionSearch} />
            <Outlet context={context} />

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
                onOpenChange={openDialogChange}
                onSubmit={handleSubmit}
                onArchive={activeTransaction ? handleArchive : undefined}
            />
        </section>
    )
}

export default TransactionsLayout
