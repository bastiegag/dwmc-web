import { useState } from 'react'
import type { CategoryFormSubmitValues, CategoryFormValues } from '@/features/categories/schemas'
import type { Category, SectionWithCategories } from '@/features/categories/types'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { CategoryForm } from './CategoryForm'

type CategoryDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    initialValues?: CategoryFormValues
    archiveEntity?: Category
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: CategoryFormSubmitValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

export const CategoryDialog = ({
    open,
    mode,
    sections,
    initialValues,
    archiveEntity,
    isPending,
    isArchivePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onArchive,
}: CategoryDialogProps) => {
    const [isArchiveConfirmOpen, setArchiveConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'Create category' : 'Edit category'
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
                description="Enter the category details and submit the form."
                closeLabel="Close category dialog"
                className="lg:max-w-md"
            >
                <CategoryForm
                    sections={sections}
                    initialValues={initialValues}
                    submitLabel={mode === 'create' ? 'Create category' : 'Save changes'}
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
                    title="Archive category?"
                    description={
                        <>
                            This will archive <strong>{archiveEntity.name}</strong>. Existing
                            transactions and budgets will remain associated with it.
                        </>
                    }
                    confirmLabel="Archive"
                    pendingLabel="Archiving..."
                    errorFallback="Unable to archive category. Please try again."
                    variant="destructive"
                    onConfirm={onArchive}
                />
            ) : null}
        </>
    )
}
