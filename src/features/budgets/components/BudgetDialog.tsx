import { useMemo, useState } from 'react'
import type { BudgetFormValues } from '@/features/budgets/schemas/budget.schema'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import { ConfirmDialog, FormDrawer } from '@/components/ui'
import { BudgetForm } from './BudgetForm'
import type { SectionWithCategories } from '@/features/categories'

type Props = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    initialValues?: BudgetFormInput
    categoryName?: string
    defaultMonth?: string
    isPending?: boolean
    isArchivePending?: boolean
    isCategoriesLoading?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: BudgetFormValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

export const BudgetDialog = ({
    open,
    mode,
    sections,
    initialValues,
    categoryName,
    defaultMonth,
    isPending = false,
    isArchivePending = false,
    isCategoriesLoading,
    errorMessage,
    onOpenChange,
    onSubmit,
    onArchive,
}: Props) => {
    const [isArchiveConfirmOpen, setArchiveConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'New Budget' : (categoryName ?? 'Edit budget')

    const values = useMemo(
        () =>
            initialValues ??
            (defaultMonth ? { categoryId: '', month: defaultMonth, amount: '0' } : undefined),
        [defaultMonth, initialValues],
    )

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && (isPending || isArchivePending)) return
        onOpenChange(nextOpen)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isPending || isArchivePending}
                title={title}
                description={
                    mode === 'edit' && categoryName
                        ? `Edit the monthly budget for ${categoryName}.`
                        : 'Set a monthly spending target for a category.'
                }
                closeLabel="Close budget dialog"
                className="lg:max-w-md"
            >
                <BudgetForm
                    sections={sections}
                    initialValues={values}
                    submitLabel={mode === 'create' ? 'Create budget' : 'Save changes'}
                    isPending={isPending}
                    isArchivePending={isArchivePending}
                    isCategoriesLoading={isCategoriesLoading}
                    isOpen={open}
                    errorMessage={errorMessage}
                    onArchive={onArchive ? () => setArchiveConfirmOpen(true) : undefined}
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            {onArchive ? (
                <ConfirmDialog
                    open={isArchiveConfirmOpen}
                    onOpenChange={setArchiveConfirmOpen}
                    title="Archive budget?"
                    description={
                        <>
                            This will archive the budget for <strong>{categoryName}</strong> (
                            {initialValues?.month}).
                        </>
                    }
                    confirmLabel="Archive"
                    pendingLabel="Archiving..."
                    errorFallback="Unable to archive budget. Please try again."
                    variant="destructive"
                    onConfirm={onArchive}
                />
            ) : null}
        </>
    )
}

export default BudgetDialog
