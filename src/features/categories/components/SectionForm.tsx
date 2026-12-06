import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Archive } from 'lucide-react'
import { ColorPickerField, FormError, TextField } from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import { sectionFormSchema, type SectionFormValues } from '@/features/categories/schemas'

type SectionFormProps = {
    initialValues?: SectionFormValues
    submitLabel: string
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onSubmit: (values: SectionFormValues) => Promise<void> | void
    onArchive?: () => Promise<void> | void
}

const defaultValues: SectionFormValues = {
    name: '',
    color: 'success',
}

export const SectionForm = ({
    initialValues,
    submitLabel,
    isPending = false,
    isArchivePending = false,
    errorMessage,
    onSubmit,
    onArchive,
}: SectionFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<SectionFormValues>({
        resolver: zodResolver(sectionFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    useEffect(() => {
        reset(initialValues ?? defaultValues)
    }, [initialValues, reset])

    const isBusy = isPending || isSubmitting || isArchivePending

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => {
                await onSubmit(values)
            })}
            noValidate
        >
            <fieldset
                disabled={isBusy}
                className="flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
            >
                <DrawerBody className="space-y-4 py-4">
                    <TextField
                        id="section-name"
                        label="Section name"
                        placeholder="Food"
                        required
                        maxLength={80}
                        {...register('name')}
                        error={errors.name?.message}
                    />

                    <Controller
                        name="color"
                        control={control}
                        render={({ field, fieldState }) => (
                            <ColorPickerField
                                id="section-color"
                                label="Color"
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
                            Archive section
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
