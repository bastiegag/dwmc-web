import { useLayoutEffect, useRef, useState } from 'react'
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
import { FEATURE_FLAGS } from '@/app/config/feature-flags'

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

type BalanceRefreshContext = {
    open: boolean
    mode: AccountDialogProps['mode']
    accountId?: string
    isArchived: boolean
    hasPendingAction: boolean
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
    const [isBalanceRefreshPending, setBalanceRefreshPending] = useState(false)
    const [balanceRefreshError, setBalanceRefreshError] = useState<string | null>(null)
    const [adjustmentError, setAdjustmentError] = useState<string | null>(null)
    const accountQuery = useAccount(account?.id, open && mode === 'edit')
    const historyQuery = useAccountBalanceAdjustments(
        account?.id,
        historyPage,
        25,
        FEATURE_FLAGS.accountBalanceAdjustments && isHistoryOpen,
    )
    const adjustmentMutation = useCreateAccountBalanceAdjustment()
    const currentBalance = accountQuery.data?.currentBalance ?? account?.currentBalance
    const isAccountArchived = accountQuery.data?.isArchived ?? account?.isArchived ?? false
    const isAdjustmentPending = adjustmentMutation.isPending
    const isAnyActionPending = Boolean(isPending || isArchivePending || isAdjustmentPending)
    const refreshContext = useRef<BalanceRefreshContext>({
        open,
        mode,
        accountId: account?.id,
        isArchived: isAccountArchived,
        hasPendingAction: isAnyActionPending,
    })
    const refreshInFlight = useRef(false)
    const refreshGeneration = useRef(0)

    useLayoutEffect(() => {
        refreshContext.current = {
            open,
            mode,
            accountId: account?.id,
            isArchived: isAccountArchived,
            hasPendingAction: isAnyActionPending,
        }
        refreshGeneration.current += 1
    }, [account?.id, isAccountArchived, isAnyActionPending, mode, open])

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isAnyActionPending) return
        if (!nextOpen) {
            refreshGeneration.current += 1
            setAdjustmentOpen(false)
            setHistoryOpen(false)
            setBalanceRefreshError(null)
        }
        onOpenChange(nextOpen)
    }
    const handleOpenAdjustment = async () => {
        if (!FEATURE_FLAGS.accountBalanceAdjustments) return
        const accountId = account?.id
        const context = refreshContext.current
        if (
            !accountId ||
            !context.open ||
            context.mode !== 'edit' ||
            context.accountId !== accountId ||
            context.isArchived ||
            context.hasPendingAction ||
            refreshInFlight.current
        ) {
            return
        }

        refreshInFlight.current = true
        setBalanceRefreshPending(true)
        const generation = ++refreshGeneration.current
        setBalanceRefreshError(null)
        try {
            const refreshed = await accountQuery.refetch()
            const latestContext = refreshContext.current
            if (
                generation !== refreshGeneration.current ||
                !latestContext.open ||
                latestContext.mode !== 'edit' ||
                latestContext.accountId !== accountId ||
                latestContext.hasPendingAction
            ) {
                return
            }
            if (refreshed.isError || !refreshed.data) {
                setBalanceRefreshError(
                    getErrorMessage(
                        refreshed.error,
                        'Could not refresh the account balance. Please try again.',
                    ),
                )
                return
            }
            if (
                refreshed.data.id !== accountId ||
                refreshed.data.isArchived ||
                latestContext.isArchived
            ) {
                setBalanceRefreshError('Archived accounts cannot be adjusted.')
                return
            }
            setAdjustmentError(null)
            setAdjustmentOpen(true)
        } catch (error) {
            const latestContext = refreshContext.current
            if (
                generation === refreshGeneration.current &&
                latestContext.open &&
                latestContext.accountId === accountId
            ) {
                setBalanceRefreshError(
                    getErrorMessage(
                        error,
                        'Could not refresh the account balance. Please try again.',
                    ),
                )
            }
        } finally {
            refreshInFlight.current = false
            setBalanceRefreshPending(false)
        }
    }
    const handleCreateAdjustment = async (input: CreateAccountBalanceAdjustmentPayload) => {
        if (!FEATURE_FLAGS.accountBalanceAdjustments || !account) return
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
        if (!FEATURE_FLAGS.accountBalanceAdjustments) return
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
                    canAdjustBalance={Boolean(
                        FEATURE_FLAGS.accountBalanceAdjustments && account && !isAccountArchived,
                    )}
                    isRefreshingBalance={isBalanceRefreshPending}
                    isBalanceLoading={accountQuery.isFetching}
                    balanceRefreshError={balanceRefreshError}
                    onAdjustBalance={
                        FEATURE_FLAGS.accountBalanceAdjustments && account
                            ? () => void handleOpenAdjustment()
                            : undefined
                    }
                    onViewBalanceHistory={
                        FEATURE_FLAGS.accountBalanceAdjustments && account
                            ? handleOpenHistory
                            : undefined
                    }
                    onArchive={
                        mode === 'edit' && onArchive ? () => setArchiveConfirmOpen(true) : undefined
                    }
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            {account && currentBalance !== undefined ? (
                <AccountBalanceAdjustmentDialog
                    open={FEATURE_FLAGS.accountBalanceAdjustments && isAdjustmentOpen}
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
                    open={FEATURE_FLAGS.accountBalanceAdjustments && isHistoryOpen}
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
