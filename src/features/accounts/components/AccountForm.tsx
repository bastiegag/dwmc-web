import { useEffect } from 'react'
import { History, Scale } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import {
    ColorPickerField,
    CurrencyInput,
    FormError,
    IconPickerField,
    SelectionFieldRow,
    SelectField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import { isSupportedMoneyAmount, MAX_MONEY_AMOUNT, toMoneyCents } from '@/shared/money'
import {
    accountFormSchema,
    type AccountFormInput,
    type AccountFormValues,
} from '@/features/accounts/schemas/account.schema'
import type { AccountType } from '@/features/accounts/types/account.types'

type AccountFormProps = {
    initialValues?: AccountFormValues
    submitLabel: string
    isPending?: boolean
    isArchivePending?: boolean
    isReconciliationPending?: boolean
    errorMessage?: string | null
    currentBalance?: number
    canAdjustBalance?: boolean
    isRefreshingBalance?: boolean
    isBalanceLoading?: boolean
    balanceRefreshError?: string | null
    onAdjustBalance?: () => void
    onViewBalanceHistory?: () => void
    onArchive?: () => Promise<void> | void
    onSubmit: (values: AccountFormValues) => Promise<void> | void
}

const defaultValues: AccountFormValues = {
    name: '',
    type: 'CHECKING',
    startingBalance: 0,
    goal: null,
    color: 'primary',
    icon: 'wallet',
}

const accountTypeOptions: { value: AccountType; label: string }[] = [
    { value: 'CHECKING', label: 'Checking' },
    { value: 'SAVINGS', label: 'Savings' },
    { value: 'CREDIT_CARD', label: 'Credit Card' },
    { value: 'CASH', label: 'Cash' },
    { value: 'INVESTMENT', label: 'Investment' },
    { value: 'LOAN', label: 'Loan' },
    { value: 'OTHER', label: 'Other' },
]

export const AccountForm = ({
    initialValues,
    submitLabel,
    isPending = false,
    isArchivePending = false,
    isReconciliationPending = false,
    errorMessage,
    currentBalance,
    canAdjustBalance = false,
    isRefreshingBalance = false,
    isBalanceLoading = false,
    balanceRefreshError,
    onAdjustBalance,
    onViewBalanceHistory,
    onArchive,
    onSubmit,
}: AccountFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        setValue,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<AccountFormInput, unknown, AccountFormValues>({
        resolver: zodResolver(accountFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    const accountType = useWatch({ control, name: 'type' })
    const startingBalance = useWatch({ control, name: 'startingBalance' })
    const isFormBusy = isPending || isSubmitting || isArchivePending || isReconciliationPending
    const currentStartingBalanceCents =
        startingBalance === null || startingBalance === undefined || startingBalance === ''
            ? 0n
            : isSupportedMoneyAmount(startingBalance)
              ? toMoneyCents(startingBalance)
              : null
    const initialStartingBalanceCents =
        initialValues === undefined
            ? currentStartingBalanceCents
            : isSupportedMoneyAmount(initialValues.startingBalance)
              ? toMoneyCents(initialValues.startingBalance)
              : null
    const hasUnsavedStartingBalance =
        initialValues !== undefined &&
        (currentStartingBalanceCents === null ||
            initialStartingBalanceCents === null ||
            currentStartingBalanceCents !== initialStartingBalanceCents)
    const hasBalanceActions = Boolean(onAdjustBalance || onViewBalanceHistory)

    useEffect(() => {
        reset(initialValues ?? defaultValues)
    }, [initialValues, reset])

    useEffect(() => {
        if (accountType !== 'SAVINGS') setValue('goal', null)
    }, [accountType, setValue])

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => await onSubmit(values))}
            noValidate
        >
            <DrawerBody className="space-y-4 py-4">
                {currentBalance !== undefined ? (
                    <section
                        aria-label={
                            hasBalanceActions
                                ? 'Current account balance and adjustment actions'
                                : 'Current account balance'
                        }
                        className={
                            hasBalanceActions
                                ? 'space-y-2 border-b border-border/60 pb-4'
                                : undefined
                        }
                    >
                        <div className={`space-y-1 px-1${hasBalanceActions ? ' pb-1' : ''}`}>
                            <p className="text-sm text-muted-foreground">Current balance</p>
                            <p className="text-2xl font-semibold tabular-nums">
                                {formatCurrency(currentBalance)}
                            </p>
                        </div>
                        {canAdjustBalance && onAdjustBalance ? (
                            <SelectionFieldRow
                                label="Adjust balance"
                                ariaValueLabel={`Current balance ${formatCurrency(currentBalance)}`}
                                value={
                                    <span className="flex min-w-0 flex-col gap-0.5">
                                        <span>Adjust balance</span>
                                        <span className="truncate text-xs font-normal text-muted-foreground">
                                            Reconcile to an actual amount
                                        </span>
                                    </span>
                                }
                                leading={<Scale className="size-4 text-muted-foreground" />}
                                disabled={
                                    isFormBusy ||
                                    isRefreshingBalance ||
                                    isBalanceLoading ||
                                    hasUnsavedStartingBalance
                                }
                                onClick={onAdjustBalance}
                            />
                        ) : null}
                        {canAdjustBalance && hasUnsavedStartingBalance ? (
                            <p role="status" className="px-1 text-xs text-muted-foreground">
                                Save or discard your starting balance change before reconciling.
                            </p>
                        ) : null}
                        {onViewBalanceHistory ? (
                            <SelectionFieldRow
                                label="Balance adjustment history"
                                value={
                                    <span className="flex min-w-0 flex-col gap-0.5">
                                        <span>Balance adjustment history</span>
                                        <span className="truncate text-xs font-normal text-muted-foreground">
                                            View past corrections
                                        </span>
                                    </span>
                                }
                                leading={<History className="size-4 text-muted-foreground" />}
                                disabled={isFormBusy}
                                onClick={onViewBalanceHistory}
                            />
                        ) : null}
                        {hasBalanceActions ? <FormError message={balanceRefreshError} /> : null}
                    </section>
                ) : null}

                <TextField
                    id="account-name"
                    label="Account name"
                    placeholder="Checking"
                    required
                    {...register('name')}
                    error={errors.name?.message}
                />

                <Controller
                    name="type"
                    control={control}
                    render={({ field, fieldState }) => (
                        <SelectField
                            id="account-type"
                            label="Type"
                            required
                            options={accountTypeOptions}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="startingBalance"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="starting-balance"
                            name={field.name}
                            ref={field.ref}
                            value={field.value === null ? null : String(field.value)}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Starting balance (at setup, optional)"
                            currency="CAD"
                            locale="fr-CA"
                            allowNegative
                            min={`-${MAX_MONEY_AMOUNT}`}
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                {accountType === 'SAVINGS' ? (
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
                ) : null}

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

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 sm:flex-col-reverse">
                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isPending || isSubmitting}
                    disabled={isArchivePending || isReconciliationPending || isRefreshingBalance}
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
                            disabled={isFormBusy || isRefreshingBalance}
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
