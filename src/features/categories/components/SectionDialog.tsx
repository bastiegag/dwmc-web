import { useState } from 'react'
import type { SectionFormValues } from '@/features/categories/schemas'
import type { SectionWithCategories } from '@/features/categories/types'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { SectionForm } from './SectionForm'

type SectionDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    initialValues?: SectionFormValues
    archiveEntity?: SectionWithCategories
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: SectionFormValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

export const SectionDialog = ({
    open,
    mode,
    initialValues,
    archiveEntity,
    isPending,
    isArchivePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onArchive,
}: SectionDialogProps) => {
    const [isArchiveConfirmOpen, setArchiveConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'Create section' : 'Edit section'
    const canArchive = mode === 'edit' && archiveEntity && !archiveEntity.isArchived && onArchive
    const preventClose = Boolean(isPending || isArchivePending)

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && preventClose) return
        onOpenChange(nextOpen)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={preventClose}
                title={title}
                description="Enter the section details and submit the form."
                closeLabel="Close section dialog"
                className="lg:max-w-md"
            >
                <SectionForm
                    initialValues={initialValues}
                    submitLabel={mode === 'create' ? 'Create section' : 'Save changes'}
                    isPending={isPending}
                    isArchivePending={isArchivePending}
                    errorMessage={errorMessage}
                    onSubmit={onSubmit}
                    onArchive={canArchive ? () => setArchiveConfirmOpen(true) : undefined}
                />
            </FormDrawer>
            {open && canArchive ? (
                <ConfirmDialog
                    key={archiveEntity.id}
                    open={isArchiveConfirmOpen}
                    onOpenChange={setArchiveConfirmOpen}
                    title="Archive section?"
                    description={
                        <>
                            This will archive <strong>{archiveEntity.name}</strong> and all
                            categories in it. Existing transactions and budgets will remain
                            associated with those categories.
                        </>
                    }
                    confirmLabel="Archive"
                    pendingLabel="Archiving..."
                    errorFallback="Unable to archive section. Please try again."
                    variant="destructive"
                    onConfirm={onArchive}
                />
            ) : null}
        </>
    )
}
