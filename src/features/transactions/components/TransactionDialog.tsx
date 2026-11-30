import { useState } from 'react'
import type { ReactNode } from 'react'
import {
    Button,
    ConfirmDialog,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui'
import { QueryState } from '@/components/feedback'
import TransactionForm from './TransactionForm'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import type { Account } from '@/features/accounts'
import type { SectionWithCategories } from '@/features/categories'

type TransactionDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    accounts: Account[]
    sections: SectionWithCategories[]
    initialValues?: TransactionFormValues | null
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    detailsLoading?: boolean
    detailsError?: string | null
    onRetryDetails?: () => void
    optionsState?: ReactNode
    onOpenChange: (open: boolean) => void
    onSubmit: (values: TransactionFormValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

export const TransactionDialog = ({
    open,
    mode,
    accounts,
    sections,
    initialValues,
    isPending = false,
    isArchivePending = false,
    errorMessage,
    detailsLoading = false,
    detailsError,
    onRetryDetails,
    optionsState,
    onOpenChange,
    onSubmit,
    onArchive,
}: TransactionDialogProps) => {
    const title = mode === 'create' ? 'New Transaction' : 'Edit transaction'
    const [isArchiveConfirmOpen, setArchiveConfirmOpen] = useState(false)
    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && (isPending || isArchivePending)) return
        onOpenChange(nextOpen)
    }
    const handleArchive = async () => {
        if (!onArchive) return
        await onArchive()
        handleOpenChange(false)
    }

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto overscroll-contain">
                    <DialogHeader className="mb-4 flex-row items-center justify-between gap-3">
                        <div>
                            <DialogTitle>{title}</DialogTitle>
                            <DialogDescription className="sr-only">
                                Enter the transaction details and submit the form.
                            </DialogDescription>
                        </div>
                        <Button
                            type="button"
                            variant="link"
                            className="no-underline hover:bg-accent/10"
                            size="sm"
                            disabled={isPending || isArchivePending}
                            onClick={() => handleOpenChange(false)}
                            aria-label="Close transaction dialog"
                        >
                            Close
                        </Button>
                    </DialogHeader>

                    {mode === 'edit' && (detailsLoading || detailsError) ? (
                        <QueryState
                            isLoading={detailsLoading}
                            isError={Boolean(detailsError)}
                            loadingLabel="Loading transaction details"
                            errorTitle="Could not load transaction"
                            errorMessage={detailsError ?? ''}
                            fallbackErrorMessage="Please retry to load the transaction details."
                            onRetry={onRetryDetails}
                        />
                    ) : (
                        <>
                            {optionsState}
                            <TransactionForm
                                accounts={accounts}
                                sections={sections}
                                initialValues={initialValues ?? undefined}
                                isPending={isPending}
                                isArchivePending={isArchivePending}
                                errorMessage={errorMessage}
                                onArchive={
                                    mode === 'edit' && onArchive
                                        ? () => setArchiveConfirmOpen(true)
                                        : undefined
                                }
                                onSubmit={onSubmit}
                            />
                        </>
                    )}
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={isArchiveConfirmOpen}
                onOpenChange={setArchiveConfirmOpen}
                title="Archive transaction?"
                description="This will archive this transaction."
                confirmLabel="Archive"
                pendingLabel="Archiving..."
                errorFallback="Unable to archive transaction. Please try again."
                variant="destructive"
                onConfirm={handleArchive}
            />
        </>
    )
}

export default TransactionDialog
