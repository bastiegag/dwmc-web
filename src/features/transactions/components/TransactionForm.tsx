import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Archive, Check } from 'lucide-react'
import {
    AccountSelectionField,
    CategorySelectionField,
    CurrencyInput,
    DateNavigatorField,
    FieldError,
    FieldLegend,
    Fieldset,
    FormError,
    TextField,
    TextareaField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter, RadioGroup, RadioGroupItem } from '@/components/ui'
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
            <DrawerBody className="space-y-5 py-4">
                {optionsState}
                <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                        <Fieldset className="space-y-1.5">
                            <FieldLegend id="type-label" className="text-sm font-medium">
                                Type
                            </FieldLegend>
                            <RadioGroup
                                aria-labelledby="type-label"
                                aria-invalid={Boolean(errors.type)}
                                aria-describedby={errors.type ? 'type-error' : undefined}
                                required
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                orientation="horizontal"
                                className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4"
                            >
                                {[
                                    { value: 'INCOME', label: 'Income' },
                                    { value: 'EXPENSE', label: 'Expense' },
                                    { value: 'TRANSFER', label: 'Transfer' },
                                    { value: 'ADJUSTMENT', label: 'Adjustment' },
                                ].map((option) => (
                                    <RadioGroupItem
                                        key={option.value}
                                        ref={field.value === option.value ? field.ref : undefined}
                                        value={option.value}
                                        disabled={isPending || isSubmitting}
                                        showIndicator={false}
                                        className="h-11 w-full min-w-0 justify-between gap-1 rounded-xl border border-border bg-muted/30 px-2 text-xs font-medium text-foreground data-checked:border-primary data-checked:bg-primary-background data-checked:text-primary"
                                    >
                                        <span className="truncate">{option.label}</span>
                                        {field.value === option.value ? (
                                            <Check
                                                className="size-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                        ) : null}
                                    </RadioGroupItem>
                                ))}
                            </RadioGroup>
                            <FieldError id="type-error">{errors.type?.message}</FieldError>
                        </Fieldset>
                    )}
                />

                <Controller
                    name="amount"
                    control={control}
                    render={({ field, fieldState }) => (
                        <div className="rounded-2xl bg-muted/30 px-4 py-4 [&>div>label]:text-center">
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
                                className="h-16 border-0 bg-transparent px-1 text-center text-4xl font-semibold tracking-tight shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-5xl"
                            />
                        </div>
                    )}
                />

                <Controller
                    name="date"
                    control={control}
                    render={({ field, fieldState }) => (
                        <DateNavigatorField
                            id="date"
                            label="Date"
                            date={
                                isValidDateOnly(field.value)
                                    ? parseDateOnly(field.value)
                                    : undefined
                            }
                            onSelect={(nextDate) =>
                                field.onChange(nextDate ? formatLocalDate(nextDate) : '')
                            }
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

                <TextareaField
                    id="note"
                    label="Note (optional)"
                    {...register('note' as const)}
                    error={errors.note?.message}
                    rows={2}
                />

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 flex-row gap-3 pt-3">
                {onArchive ? (
                    <Button
                        type="button"
                        color="destructive"
                        variant="outlined"
                        className="h-11 min-w-0 flex-1"
                        disabled={isPending || isSubmitting || isArchivePending}
                        isLoading={isArchivePending}
                        loadingText="Archiving..."
                        aria-label="Archive transaction"
                        onClick={onArchive}
                    >
                        <Archive aria-hidden="true" />
                        <span>Archive</span>
                    </Button>
                ) : null}
                <Button
                    type="submit"
                    className={onArchive ? 'h-11 min-w-0 flex-[1.4]' : 'h-11 w-full'}
                    isLoading={isPending || isSubmitting}
                    loadingText="Saving..."
                >
                    Save
                </Button>
            </DrawerFooter>
        </form>
    )
}

export default TransactionForm
