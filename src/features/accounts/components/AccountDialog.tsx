import { useState } from 'react'
import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { AccountForm } from './AccountForm'

type AccountDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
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
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isPending || isArchivePending}
                title={title}
                description="Enter the account details and submit the form."
                closeLabel="Close account dialog"
                className="lg:max-w-md"
            >
                <AccountForm
                    initialValues={initialValues}
                    submitLabel={mode === 'create' ? 'Create account' : 'Save changes'}
                    isPending={isPending}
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
