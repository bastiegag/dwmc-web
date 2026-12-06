import { QueryState } from '@/components/feedback'
import { DrawerBody, FormDrawer, Pagination } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import type { AccountBalanceAdjustmentHistoryResponse } from '@/features/accounts/types/account.types'

type AccountBalanceAdjustmentHistoryDialogProps = {
    open: boolean
    accountName: string
    history?: AccountBalanceAdjustmentHistoryResponse
    isLoading?: boolean
    isError?: boolean
    errorMessage?: string | null
    page: number
    onOpenChange: (open: boolean) => void
    onPageChange: (page: number) => void
    onRetry: () => void
}

const formatCreatedAt = (value: string) =>
    new Intl.DateTimeFormat('fr-CA', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value))

const correctionColor = (amount: number) =>
    amount > 0 ? 'text-success' : amount < 0 ? 'text-destructive' : 'text-muted-foreground'

export const AccountBalanceAdjustmentHistoryDialog = ({
    open,
    accountName,
    history,
    isLoading = false,
    isError = false,
    errorMessage,
    page,
    onOpenChange,
    onPageChange,
    onRetry,
}: AccountBalanceAdjustmentHistoryDialogProps) => {
    return (
        <FormDrawer
            open={open}
            onOpenChange={onOpenChange}
            title="Balance adjustment history"
            description={accountName}
            closeLabel="Close balance adjustment history"
            className="lg:max-w-xl"
        >
            <DrawerBody className="space-y-4 py-4">
                <QueryState
                    isLoading={isLoading}
                    isError={isError}
                    loadingLabel="Loading balance adjustment history"
                    errorTitle="Could not load balance adjustment history"
                    errorMessage={errorMessage}
                    fallbackErrorMessage="Please retry to load the balance adjustment history."
                    onRetry={onRetry}
                />
                {!isLoading && !isError && history?.data.length === 0 ? (
                    <p className="rounded-lg border border-border/60 px-4 py-8 text-center text-sm text-muted-foreground">
                        No balance adjustments yet.
                    </p>
                ) : null}
                {!isLoading && !isError && history && history.data.length > 0 ? (
                    <>
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                            {history.meta.total} balance{' '}
                            {history.meta.total === 1 ? 'adjustment' : 'adjustments'}
                        </p>
                        <ol className="space-y-3">
                            {history.data.map((adjustment) => (
                                <li
                                    key={adjustment.id}
                                    className="space-y-3 rounded-lg border border-border/60 p-4"
                                >
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <time
                                            dateTime={adjustment.createdAt}
                                            className="text-sm text-muted-foreground"
                                        >
                                            {formatCreatedAt(adjustment.createdAt)}
                                        </time>
                                        <p
                                            className={`font-semibold tabular-nums ${correctionColor(adjustment.amount)}`}
                                        >
                                            {formatCurrency(adjustment.amount)}
                                        </p>
                                    </div>
                                    <dl className="grid grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Previous balance
                                            </dt>
                                            <dd className="mt-1 font-medium tabular-nums">
                                                {formatCurrency(adjustment.previousBalance)}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Resulting balance
                                            </dt>
                                            <dd className="mt-1 font-medium tabular-nums">
                                                {formatCurrency(adjustment.resultingBalance)}
                                            </dd>
                                        </div>
                                    </dl>
                                    {adjustment.note ? (
                                        <p className="break-words whitespace-pre-wrap border-t border-border/60 pt-3 text-sm text-muted-foreground">
                                            {adjustment.note}
                                        </p>
                                    ) : null}
                                </li>
                            ))}
                        </ol>
                        <Pagination
                            page={page}
                            totalPages={history.meta.totalPages}
                            onPageChange={onPageChange}
                            showPageNumbers
                            label="Balance adjustment history pagination"
                        />
                    </>
                ) : null}
            </DrawerBody>
        </FormDrawer>
    )
}

export default AccountBalanceAdjustmentHistoryDialog
