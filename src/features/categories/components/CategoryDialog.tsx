import type { CategoryFormSubmitValues, CategoryFormValues } from '@/features/categories/schemas'
import type { SectionWithCategories } from '@/features/categories/types'
import { FormDrawer } from '@/components/ui'
import { CategoryForm } from './CategoryForm'

type CategoryDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    initialValues?: CategoryFormValues
    isPending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: CategoryFormSubmitValues) => Promise<void> | void
}

export const CategoryDialog = ({
    open,
    mode,
    sections,
    initialValues,
    isPending,
    errorMessage,
    onOpenChange,
    onSubmit,
}: CategoryDialogProps) => {
    const title = mode === 'create' ? 'Create category' : 'Edit category'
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
            description="Enter the category details and submit the form."
            closeLabel="Close category dialog"
            className="lg:max-w-md"
        >
            <CategoryForm
                sections={sections}
                initialValues={initialValues}
                submitLabel={mode === 'create' ? 'Create category' : 'Save changes'}
                isPending={isPending}
                errorMessage={errorMessage}
                onSubmit={onSubmit}
            />
        </FormDrawer>
    )
}
