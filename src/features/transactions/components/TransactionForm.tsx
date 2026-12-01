import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    AccountSelectionField,
    CategorySelectionField,
    CurrencyInput,
    DatePickerField,
    FormError,
    SelectField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import {
    transactionFormSchema,
    type TransactionFormInput,
    type TransactionFormValues,
    defaultTransactionFormValues,
} from '@/features/transactions/schemas/transaction.schema'
import { MAX_MONEY_AMOUNT } from '@/shared/money'
import { formatLocalDate, isValidDateOnly, parseDateOnly } from '@/shared/date/date.utils'
import type { Account } from '@/features/accounts'
import type { SectionWithCategories } from '@/features/categories/types'

type TransactionFormProps = {
    accounts: Account[]
    sections: SectionWithCategories[]
    initialValues?: TransactionFormValues
    isPending?: boolean
    isArchivePending?: boolean
    errorMessage?: string | null
    optionsState?: ReactNode
    onArchive?: () => void
    onSubmit: (values: TransactionFormValues) => Promise<void> | void
}

export const TransactionForm = ({
    accounts,
    sections,
    initialValues,
    isPending = false,
    isArchivePending = false,
    errorMessage,
    optionsState,
    onArchive,
    onSubmit,
}: TransactionFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        reset,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<TransactionFormInput, unknown, TransactionFormValues>({
        resolver: zodResolver(transactionFormSchema),
        defaultValues: initialValues ?? defaultTransactionFormValues,
    })

    useEffect(() => reset(initialValues ?? defaultTransactionFormValues), [initialValues, reset])

    const type = useWatch({ control, name: 'type' })

    useEffect(() => {
        if (type === 'TRANSFER') {
            setValue('accountId', null)
            setValue('categoryId', null)
            setValue('merchant', null)
        } else if (type === 'ADJUSTMENT') {
            setValue('categoryId', null)
            setValue('merchant', null)
            setValue('fromAccountId', null)
            setValue('toAccountId', null)
        } else {
            setValue('fromAccountId', null)
            setValue('toAccountId', null)
        }
    }, [type, setValue])

    const submit = async (values: TransactionFormValues) => {
        const normalized = { ...values }
        if (!normalized.categoryId) normalized.categoryId = null
        if (!normalized.merchant) normalized.merchant = null
        if (!normalized.note) normalized.note = null
        await onSubmit(normalized)
    }

    return (
        <form
            onSubmit={handleSubmit(async (values) => await submit(values))}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
        >
            <DrawerBody className="space-y-4 py-4">
                {optionsState}
                <Controller
                    name="type"
                    control={control}
                    render={({ field, fieldState }) => (
                        <SelectField
                            id="type"
                            label="Type"
                            required
                            options={[
                                { value: 'INCOME', label: 'Income' },
                                { value: 'EXPENSE', label: 'Expense' },
                                { value: 'TRANSFER', label: 'Transfer' },
                                { value: 'ADJUSTMENT', label: 'Adjustment' },
                            ]}
                            value={field.value}
                            onValueChange={(value) => {
                                if (value) field.onChange(value)
                            }}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            error={fieldState.error?.message}
                            placeholder="Select transaction type"
                        />
                    )}
                />

                <Controller
                    name="amount"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="amount"
                            name={field.name}
                            ref={field.ref}
                            value={
                                field.value === null || field.value === undefined
                                    ? null
                                    : String(field.value)
                            }
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label={type === 'ADJUSTMENT' ? 'Balance adjustment' : 'Amount'}
                            required
                            currency="CAD"
                            locale="fr-CA"
                            allowNegative={type === 'ADJUSTMENT'}
                            min={type === 'ADJUSTMENT' ? `-${MAX_MONEY_AMOUNT}` : undefined}
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="date"
                    control={control}
                    render={({ field, fieldState }) => (
                        <DatePickerField
                            id="date"
                            label="Date"
                            date={
                                isValidDateOnly(field.value)
                                    ? parseDateOnly(field.value)
                                    : undefined
                            }
                            onSelect={(date) => field.onChange(date ? formatLocalDate(date) : '')}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            required
                            error={fieldState.error?.message}
                        />
                    )}
                />

                {(type === 'INCOME' || type === 'EXPENSE' || type === 'ADJUSTMENT') && (
                    <Controller
                        name="accountId"
                        control={control}
                        render={({ field, fieldState }) => (
                            <AccountSelectionField
                                id="accountId"
                                label="Account"
                                name={field.name}
                                accounts={accounts}
                                required
                                value={field.value ?? null}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                                error={fieldState.error?.message}
                                placeholder="Select account"
                            />
                        )}
                    />
                )}

                {type !== 'TRANSFER' && type !== 'ADJUSTMENT' && (
                    <Controller
                        name="categoryId"
                        control={control}
                        render={({ field, fieldState }) => {
                            return (
                                <CategorySelectionField
                                    id="categoryId"
                                    label="Category (optional)"
                                    name={field.name}
                                    sections={sections}
                                    value={field.value ?? null}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="No category"
                                    includeNoCategory
                                />
                            )
                        }}
                    />
                )}

                {(type === 'INCOME' || type === 'EXPENSE') && (
                    <TextField
                        id="merchant"
                        label="Merchant (optional)"
                        {...register('merchant' as const)}
                        error={errors.merchant?.message}
                    />
                )}

                {type === 'TRANSFER' && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Controller
                            name="fromAccountId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <AccountSelectionField
                                    id="fromAccountId"
                                    label="From account"
                                    name={field.name}
                                    accounts={accounts}
                                    required
                                    value={field.value ?? null}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="Select account"
                                />
                            )}
                        />
                        <Controller
                            name="toAccountId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <AccountSelectionField
                                    id="toAccountId"
                                    label="To account"
                                    name={field.name}
                                    accounts={accounts}
                                    required
                                    value={field.value ?? null}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="Select account"
                                />
                            )}
                        />
                    </div>
                )}

                <TextField
                    id="note"
                    label="Note (optional)"
                    {...register('note' as const)}
                    error={errors.note?.message}
                />

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 sm:flex-col-reverse">
                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isPending || isSubmitting}
                    loadingText="Saving..."
                >
                    Save
                </Button>

                {onArchive ? (
                    <div className="border-t border-border/60 pt-4">
                        <Button
                            type="button"
                            color="destructive"
                            variant="outlined"
                            className="w-full"
                            disabled={isPending || isSubmitting || isArchivePending}
                            isLoading={isArchivePending}
                            loadingText="Archiving..."
                            onClick={onArchive}
                        >
                            Archive transaction
                        </Button>
                    </div>
                ) : null}
            </DrawerFooter>
        </form>
    )
}

export default TransactionForm
