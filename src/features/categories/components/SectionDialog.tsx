import type { SectionFormValues } from '@/features/categories/schemas'
import { FormDrawer } from '@/components/ui'
import { SectionForm } from './SectionForm'

type SectionDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    initialValues?: SectionFormValues
    isPending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: SectionFormValues) => Promise<void> | void
}

export const SectionDialog = ({
    open,
    mode,
    initialValues,
    isPending,
    errorMessage,
    onOpenChange,
    onSubmit,
}: SectionDialogProps) => {
    const title = mode === 'create' ? 'Create section' : 'Edit section'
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
            description="Enter the section details and submit the form."
            closeLabel="Close section dialog"
            className="lg:max-w-md"
        >
            <SectionForm
                initialValues={initialValues}
                submitLabel={mode === 'create' ? 'Create section' : 'Save changes'}
                isPending={isPending}
                errorMessage={errorMessage}
                onSubmit={onSubmit}
            />
        </FormDrawer>
    )
}
