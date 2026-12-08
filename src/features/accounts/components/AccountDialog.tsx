import { useMemo, useState } from 'react'
import type {
    AccountFormSubmission,
    AccountFormValues,
} from '@/features/accounts/schemas/account.schema'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { useAccount } from '@/features/accounts/hooks'
import type { Account } from '@/features/accounts/types/account.types'
import { AccountForm } from './AccountForm'

type AccountDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    account?: Account | null
    initialValues?: AccountFormValues
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: AccountFormSubmission) => Promise<void> | void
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
    const accountQuery = useAccount(account?.id, open && mode === 'edit')
    const latestAccount = accountQuery.data?.id === account?.id ? accountQuery.data : account
    const formInitialValues = useMemo(() => {
        if (mode === 'edit' && latestAccount) {
            return {
                name: latestAccount.name,
                currentBalance: latestAccount.currentBalance,
                goal: latestAccount.goal,
                color: latestAccount.color,
                icon: latestAccount.icon,
            }
        }
        return initialValues
    }, [initialValues, latestAccount, mode])
    const isAnyActionPending = Boolean(isPending || isArchivePending)

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isAnyActionPending) return
        onOpenChange(nextOpen)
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
                    key={open ? (mode === 'edit' ? (account?.id ?? 'edit') : 'create') : 'closed'}
                    initialValues={formInitialValues}
                    submitLabel={mode === 'create' ? 'Create account' : 'Save changes'}
                    isPending={Boolean(isPending)}
                    isArchivePending={isArchivePending}
                    errorMessage={errorMessage}
                    onArchive={
                        mode === 'edit' && onArchive ? () => setArchiveConfirmOpen(true) : undefined
                    }
                    onSubmit={onSubmit}
                />
            </FormDrawer>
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
