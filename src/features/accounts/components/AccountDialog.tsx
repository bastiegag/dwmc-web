import { useState } from 'react'
import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { getErrorMessage } from '@/shared/errors'
import {
    useAccount,
    useAccountBalanceAdjustments,
    useCreateAccountBalanceAdjustment,
} from '@/features/accounts/hooks'
import type {
    Account,
    CreateAccountBalanceAdjustmentPayload,
} from '@/features/accounts/types/account.types'
import { AccountForm } from './AccountForm'
import { AccountBalanceAdjustmentDialog } from './AccountBalanceAdjustmentDialog'
import { AccountBalanceAdjustmentHistoryDialog } from './AccountBalanceAdjustmentHistoryDialog'

type AccountDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    account?: Account | null
    initialValues?: AccountFormValues
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: AccountFormValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

export const AccountDialog = ({
    open,
    mode,
    account = null,
    initialValues,
    isPending,
    isArchivePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onArchive,
}: AccountDialogProps) => {
    const title = mode === 'create' ? 'Create account' : 'Edit account'
    const [isArchiveConfirmOpen, setArchiveConfirmOpen] = useState(false)
    const [isAdjustmentOpen, setAdjustmentOpen] = useState(false)
    const [isHistoryOpen, setHistoryOpen] = useState(false)
    const [historyPage, setHistoryPage] = useState(1)
    const [balanceRefreshError, setBalanceRefreshError] = useState<string | null>(null)
    const [adjustmentError, setAdjustmentError] = useState<string | null>(null)
    const accountQuery = useAccount(account?.id, open && mode === 'edit')
    const historyQuery = useAccountBalanceAdjustments(account?.id, historyPage, 25, isHistoryOpen)
    const adjustmentMutation = useCreateAccountBalanceAdjustment()
    const currentBalance = accountQuery.data?.currentBalance ?? account?.currentBalance
    const isAdjustmentPending = adjustmentMutation.isPending
    const isAnyActionPending = Boolean(isPending || isArchivePending || isAdjustmentPending)

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isAnyActionPending) return
        if (!nextOpen) {
            setAdjustmentOpen(false)
            setHistoryOpen(false)
            setBalanceRefreshError(null)
        }
        onOpenChange(nextOpen)
    }
    const handleOpenAdjustment = async () => {
        if (!account || account.isArchived || isAnyActionPending) return
        setBalanceRefreshError(null)
        const refreshed = await accountQuery.refetch()
        if (refreshed.isError || !refreshed.data) {
            setBalanceRefreshError(
                getErrorMessage(
                    refreshed.error,
                    'Could not refresh the account balance. Please try again.',
                ),
            )
            return
        }
        setAdjustmentError(null)
        setAdjustmentOpen(true)
    }
    const handleCreateAdjustment = async (input: CreateAccountBalanceAdjustmentPayload) => {
        if (!account) return
        setAdjustmentError(null)
        try {
            await adjustmentMutation.mutateAsync({ id: account.id, input })
            setAdjustmentOpen(false)
        } catch (error) {
            setAdjustmentError(
                getErrorMessage(error, 'Unable to adjust this account balance. Please try again.'),
            )
        }
    }
    const handleOpenHistory = () => {
        setHistoryPage(1)
        setHistoryOpen(true)
    }
    const handleArchive = async () => {
        if (!onArchive) return
        await onArchive()
        handleOpenChange(false)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isAnyActionPending}
                title={title}
                description="Enter the account details and submit the form."
                closeLabel="Close account dialog"
                className="lg:max-w-md"
            >
                <AccountForm
                    initialValues={initialValues}
                    submitLabel={mode === 'create' ? 'Create account' : 'Save changes'}
                    isPending={Boolean(isPending)}
                    isArchivePending={isArchivePending}
                    isReconciliationPending={isAdjustmentPending}
                    errorMessage={errorMessage}
                    currentBalance={currentBalance}
                    canAdjustBalance={Boolean(account && !account.isArchived)}
                    isRefreshingBalance={accountQuery.isFetching}
                    balanceRefreshError={balanceRefreshError}
                    onAdjustBalance={account ? () => void handleOpenAdjustment() : undefined}
                    onViewBalanceHistory={account ? handleOpenHistory : undefined}
                    onArchive={
                        mode === 'edit' && onArchive ? () => setArchiveConfirmOpen(true) : undefined
                    }
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            {account && currentBalance !== undefined ? (
                <AccountBalanceAdjustmentDialog
                    open={isAdjustmentOpen}
                    accountName={account.name}
                    currentBalance={currentBalance}
                    isPending={isAdjustmentPending}
                    errorMessage={adjustmentError}
                    onOpenChange={setAdjustmentOpen}
                    onSubmit={handleCreateAdjustment}
                />
            ) : null}
            {account ? (
                <AccountBalanceAdjustmentHistoryDialog
                    open={isHistoryOpen}
                    accountName={account.name}
                    history={historyQuery.data}
                    isLoading={historyQuery.isLoading}
                    isError={historyQuery.isError}
                    errorMessage={
                        historyQuery.isError ? getErrorMessage(historyQuery.error, '') : null
                    }
                    page={historyPage}
                    onOpenChange={setHistoryOpen}
                    onPageChange={setHistoryPage}
                    onRetry={() => void historyQuery.refetch()}
                />
            ) : null}
            <ConfirmDialog
                open={isArchiveConfirmOpen}
                onOpenChange={setArchiveConfirmOpen}
                title="Archive account?"
                description="This will archive this account."
                confirmLabel="Archive"
                pendingLabel="Archiving..."
                errorFallback="Unable to archive account. Please try again."
                variant="destructive"
                onConfirm={handleArchive}
            />
        </>
    )
}

export default AccountDialog
