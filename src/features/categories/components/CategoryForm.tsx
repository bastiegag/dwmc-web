import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Archive } from 'lucide-react'
import { IconPickerField, FormError, SelectField, TextField } from '@/components/form'
import { Button, DrawerBody, DrawerFooter, SelectItem } from '@/components/ui'
import {
    categoryFormSchema,
    type CategoryFormSubmitValues,
    type CategoryFormValues,
} from '@/features/categories/schemas'
import type { SectionWithCategories } from '@/features/categories/types'

type CategoryFormProps = {
    sections: SectionWithCategories[]
    initialValues?: CategoryFormValues
    submitLabel: string
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onSubmit: (values: CategoryFormSubmitValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

const defaultValues: CategoryFormValues = {
    name: '',
    icon: 'shopping-cart',
    sectionId: '',
}

export const CategoryForm = ({
    sections,
    initialValues,
    submitLabel,
    isPending = false,
    isArchivePending = false,
    errorMessage,
    onSubmit,
    onArchive,
}: CategoryFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<CategoryFormValues>({
        resolver: zodResolver(categoryFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    useEffect(() => {
        reset(initialValues ?? defaultValues)
    }, [initialValues, reset])

    const isBusy = isPending || isSubmitting || isArchivePending
    const selectableSections = sections.filter(
        (section) => !section.isArchived || section.id === initialValues?.sectionId,
    )

    const submit = async (values: CategoryFormValues) => {
        const currentSection = sections.find((section) => section.id === initialValues?.sectionId)
        if (currentSection?.isArchived && values.sectionId === initialValues?.sectionId) {
            await onSubmit({ name: values.name, icon: values.icon })
            return
        }

        await onSubmit(values)
    }

    return (
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit(submit)} noValidate>
            <fieldset
                disabled={isBusy}
                className="flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
            >
                <DrawerBody className="space-y-4 py-4">
                    <TextField
                        id="category-name"
                        label="Category name"
                        placeholder="Groceries"
                        required
                        maxLength={80}
                        {...register('name')}
                        error={errors.name?.message}
                    />

                    <Controller
                        name="icon"
                        control={control}
                        render={({ field, fieldState }) => (
                            <IconPickerField
                                id="category-icon"
                                label="Icon"
                                required
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                                disabled={isBusy}
                                error={fieldState.error?.message}
                            />
                        )}
                    />

                    <Controller
                        name="sectionId"
                        control={control}
                        render={({ field, fieldState }) => {
                            const selectedSection = sections.find(
                                (section) => section.id === field.value,
                            )

                            return (
                                <SelectField
                                    id="category-section"
                                    label="Section"
                                    name={field.name}
                                    required
                                    value={field.value || null}
                                    onValueChange={(value) => field.onChange(value ?? '')}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    disabled={isBusy || selectableSections.length === 0}
                                    error={fieldState.error?.message}
                                    description={
                                        selectableSections.length === 0
                                            ? 'No active sections are available. Create a section before adding a category.'
                                            : undefined
                                    }
                                    placeholder="Select a section"
                                    valueLabel={
                                        selectedSection
                                            ? `${selectedSection.name}${selectedSection.isArchived ? ' (archived)' : ''}`
                                            : undefined
                                    }
                                >
                                    {sections.map((section) => (
                                        <SelectItem
                                            key={section.id}
                                            value={section.id}
                                            disabled={
                                                section.isArchived &&
                                                section.id !== initialValues?.sectionId
                                            }
                                        >
                                            {section.name}
                                            {section.isArchived ? ' (archived)' : ''}
                                        </SelectItem>
                                    ))}
                                </SelectField>
                            )
                        }}
                    />
                </DrawerBody>
                <DrawerFooter className="mt-0">
                    <FormError message={errorMessage} />
                    {onArchive ? (
                        <Button
                            type="button"
                            variant="outlined"
                            color="destructive"
                            className="w-full"
                            isLoading={isArchivePending}
                            loadingText="Archiving..."
                            onClick={onArchive}
                        >
                            <Archive aria-hidden="true" />
                            Archive category
                        </Button>
                    ) : null}
                    <Button
                        type="submit"
                        className="w-full"
                        isLoading={isBusy}
                        loadingText="Saving..."
                    >
                        {submitLabel}
                    </Button>
                </DrawerFooter>
            </fieldset>
        </form>
    )
}
