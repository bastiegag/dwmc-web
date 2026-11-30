import { useState } from 'react'
import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'
import {
    Button,
    ConfirmDialog,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui'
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
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="max-w-md">
                    <DialogHeader className="mb-4 flex-row items-center justify-between gap-3">
                        <DialogTitle>{title}</DialogTitle>
                        <Button
                            type="button"
                            variant="link"
                            className="no-underline hover:bg-accent/10"
                            size="sm"
                            disabled={isPending || isArchivePending}
                            onClick={() => handleOpenChange(false)}
                            aria-label="Close account dialog"
                        >
                            Close
                        </Button>
                    </DialogHeader>
                    <DialogDescription className="sr-only">
                        Enter the account details and submit the form.
                    </DialogDescription>

                    <AccountForm
                        initialValues={initialValues}
                        submitLabel={mode === 'create' ? 'Create account' : 'Save changes'}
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
                </DialogContent>
            </Dialog>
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
