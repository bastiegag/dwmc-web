import { useCallback, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui'
import { PageHeader } from '@/components/layout'
import { useAuth } from '@/features/auth'
import TransactionDialog from '@/features/transactions/components/TransactionDialog'
import TransactionFilterDialog from '@/features/transactions/components/TransactionFilterDialog'
import { TransactionOptionsState } from '@/features/transactions/components/TransactionOptionsState'
import { TransactionsSectionNavigation } from '@/features/transactions/components/TransactionsSectionNavigation'
import {
    useCreateTransaction,
    useDeleteTransaction,
    useUpdateTransaction,
    useTransactionOptions,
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
    getRememberedTransactionDate,
    rememberTransactionDate,
} from '@/features/transactions/utils/transaction-date-storage'
import {
    createTransactionFormValues,
    toTransactionFormValues,
} from '@/features/transactions/utils/transaction-form-values'
import { getErrorMessage } from '@/shared/errors'
import { formatLocalDate } from '@/shared/date'
import { addMonths, formatMonthLabel, getMonthRange, MonthNavigator } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'
import type {
    TransactionCountReport,
    TransactionsLayoutContext,
} from './transactions-layout-context'

export const TransactionsLayout = () => {
    const location = useLocation()
    const { user } = useAuth()
    const { month, filters, commit } = useTransactionUrlState()
    const selectionKey = getTransactionUrlStateKey(month, filters)
    const [countReport, setCountReport] = useState<{
        selectionKey: string
        report: TransactionCountReport
    } | null>(null)
    const [isDialogOpen, setDialogOpen] = useState(false)
    const [isFilterDialogOpen, setFilterDialogOpen] = useState(false)
    const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const { accountsQuery, sectionsQuery, sectionColorsById } = useTransactionOptions(
        Boolean(activeTransaction),
    )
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
        (nextMonth: string, nextFilters: typeof filters) => {
            commit(nextMonth, normalizeTransactionFilterValues(nextFilters))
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
            return toTransactionFormValues(activeTransaction)
        }

        const { startDate, endDate } = getMonthRange(month)
        const rememberedDate = getRememberedTransactionDate(user?.id, month)
        const today = formatLocalDate()
        const date = rememberedDate ?? (today >= startDate && today <= endDate ? today : startDate)

        return createTransactionFormValues(date)
    }, [activeTransaction, month, user?.id])

    const context = useMemo<TransactionsLayoutContext>(
        () => ({
            month,
            filters,
            selectionKey,
            transactionSearch,
            sectionColorsById,
            commitSelection: handleCommitSelection,
            reportCount,
            openEdit,
        }),
        [
            month,
            filters,
            selectionKey,
            transactionSearch,
            sectionColorsById,
            handleCommitSelection,
            reportCount,
            openEdit,
        ],
    )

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
                <MonthNavigator
                    label={formatMonthLabel(month, 'en-CA')}
                    subtitle={countSubtitle}
                    isSubtitleLoading={countIsLoading && !countIsError}
                    onPreviousMonth={() => handleCommitSelection(addMonths(month, -1), filters)}
                    onNextMonth={() => handleCommitSelection(addMonths(month, 1), filters)}
                    onMonthClick={() => setFilterDialogOpen(true)}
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
                month={month}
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
