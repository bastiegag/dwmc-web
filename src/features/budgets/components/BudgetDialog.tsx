import { useMemo } from 'react'
import type { BudgetFormValues } from '@/features/budgets/schemas/budget.schema'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import { FormDrawer } from '@/components/ui'
import { BudgetForm } from './BudgetForm'
import type { SectionWithCategories } from '@/features/categories'

type Props = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    initialValues?: BudgetFormInput
    defaultMonth?: string
    isPending?: boolean
    isCategoriesLoading?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: BudgetFormValues) => Promise<void> | void
}

export const BudgetDialog = ({
    open,
    mode,
    sections,
    initialValues,
    defaultMonth,
    isPending = false,
    isCategoriesLoading,
    errorMessage,
    onOpenChange,
    onSubmit,
}: Props) => {
    const title = mode === 'create' ? 'New Budget' : 'Edit budget'

    const values = useMemo(
        () =>
            initialValues ??
            (defaultMonth ? { categoryId: '', month: defaultMonth, amount: '0' } : undefined),
        [defaultMonth, initialValues],
    )

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isPending) return
        onOpenChange(nextOpen)
    }

    return (
        <FormDrawer
            open={open}
            onOpenChange={handleOpenChange}
            preventClose={isPending}
            title={title}
            description="Enter the budget details and submit the form."
            closeLabel="Close budget dialog"
            className="lg:max-w-md"
        >
            <BudgetForm
                sections={sections}
                initialValues={values}
                submitLabel={mode === 'create' ? 'Create budget' : 'Save changes'}
                isPending={isPending}
                isCategoriesLoading={isCategoriesLoading}
                errorMessage={errorMessage}
                onSubmit={onSubmit}
            />
        </FormDrawer>
    )
}

export default BudgetDialog
