import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import {
    ColorPickerField,
    CurrencyInput,
    FormError,
    IconPickerField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import { MAX_MONEY_AMOUNT } from '@/shared/money'
import {
    accountFormSchema,
    type AccountFormInput,
    type AccountFormSubmission,
    type AccountFormValues,
} from '@/features/accounts/schemas/account.schema'

type AccountFormProps = {
    initialValues?: AccountFormValues
    submitLabel: string
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    onArchive?: () => Promise<void> | void
    onSubmit: (values: AccountFormSubmission) => Promise<void> | void
}

const defaultValues: AccountFormValues = {
    name: '',
    currentBalance: 0,
    goal: null,
    color: 'primary',
    icon: 'wallet',
}

export const AccountForm = ({
    initialValues,
    submitLabel,
    isPending = false,
    isArchivePending = false,
    errorMessage,
    onArchive,
    onSubmit,
}: AccountFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        reset,
        formState: { errors, isSubmitting, dirtyFields },
    } = useForm<AccountFormInput, unknown, AccountFormValues>({
        resolver: zodResolver(accountFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    const isFormBusy = isPending || isSubmitting || isArchivePending

    useEffect(() => {
        reset(initialValues ?? defaultValues, { keepDirtyValues: true })
    }, [initialValues, reset])

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => {
                if (initialValues && !dirtyFields.currentBalance) {
                    await onSubmit({
                        name: values.name,
                        goal: values.goal,
                        color: values.color,
                        icon: values.icon,
                    })
                    return
                }

                await onSubmit(values)
            })}
            noValidate
        >
            <DrawerBody className="space-y-4 py-4">
                <TextField
                    id="account-name"
                    label="Account name"
                    placeholder="Checking"
                    required
                    {...register('name')}
                    error={errors.name?.message}
                />

                <Controller
                    name="currentBalance"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="current-balance"
                            name={field.name}
                            ref={field.ref}
                            value={field.value === null ? null : String(field.value)}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Current balance"
                            currency="CAD"
                            locale="fr-CA"
                            allowNegative
                            min={`-${MAX_MONEY_AMOUNT}`}
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="goal"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="goal"
                            name={field.name}
                            ref={field.ref}
                            value={
                                field.value === null || field.value === undefined
                                    ? null
                                    : String(field.value)
                            }
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Savings goal (optional)"
                            currency="CAD"
                            locale="fr-CA"
                            min="0.01"
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="icon"
                    control={control}
                    render={({ field, fieldState }) => (
                        <IconPickerField
                            id="account-icon"
                            label="Icon"
                            required
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            disabled={isFormBusy}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="color"
                    control={control}
                    render={({ field, fieldState }) => (
                        <ColorPickerField
                            id="account-color"
                            label="Color"
                            required
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            disabled={isFormBusy}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 sm:flex-col-reverse">
                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isPending || isSubmitting}
                    disabled={isArchivePending}
                    loadingText="Saving..."
                >
                    {submitLabel}
                </Button>

                {onArchive ? (
                    <div className="border-t border-border/60 pt-4">
                        <Button
                            type="button"
                            color="destructive"
                            variant="outlined"
                            className="w-full"
                            disabled={isFormBusy}
                            isLoading={isArchivePending}
                            loadingText="Archiving..."
                            onClick={onArchive}
                        >
                            Archive account
                        </Button>
                    </div>
                ) : null}
            </DrawerFooter>
        </form>
    )
}

export default AccountForm
