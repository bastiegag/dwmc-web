import { useEffect, useId, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, DrawerBody, DrawerFooter, FormDrawer } from '@/components/ui'
import { CurrencyInput, FormError, TextareaField } from '@/components/form'
import { formatCurrency, formatSignedCurrency } from '@/lib/format-currency'
import {
    fromMoneyCents,
    isSupportedMoneyAmount,
    MAX_MONEY_AMOUNT,
    MAX_MONEY_CENTS,
    toMoneyCents,
} from '@/shared/money'
import type { CreateAccountBalanceAdjustmentPayload } from '@/features/accounts/types/account.types'
import {
    accountBalanceAdjustmentFormSchema,
    type AccountBalanceAdjustmentFormInput,
    type AccountBalanceAdjustmentFormValues,
} from '@/features/accounts/schemas/account-balance-adjustment.schema'

type AccountBalanceAdjustmentDialogProps = {
    open: boolean
    accountName: string
    currentBalance: number
    isPending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (input: CreateAccountBalanceAdjustmentPayload) => Promise<void>
}

export const AccountBalanceAdjustmentDialog = ({
    open,
    accountName,
    currentBalance,
    isPending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
}: AccountBalanceAdjustmentDialogProps) => {
    const formId = useId()
    const actualBalanceId = `${formId}-actual-balance`
    const noteId = `${formId}-note`
    const {
        control,
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting, isValid },
    } = useForm<AccountBalanceAdjustmentFormInput, unknown, AccountBalanceAdjustmentFormValues>({
        resolver: zodResolver(accountBalanceAdjustmentFormSchema),
        mode: 'onChange',
        defaultValues: { actualBalance: String(currentBalance), note: '' },
    })
    const actualBalance = useWatch({ control, name: 'actualBalance' })
    const balanceCents = useMemo(() => {
        if (actualBalance === null || !isSupportedMoneyAmount(actualBalance)) return null
        return toMoneyCents(actualBalance)
    }, [actualBalance])
    const currentBalanceCents = useMemo(() => toMoneyCents(currentBalance), [currentBalance])
    const correctionCents = balanceCents === null ? null : balanceCents - currentBalanceCents
    const correctionIsSupported =
        correctionCents !== null &&
        currentBalanceCents <= MAX_MONEY_CENTS &&
        currentBalanceCents >= -MAX_MONEY_CENTS &&
        correctionCents <= MAX_MONEY_CENTS &&
        correctionCents >= -MAX_MONEY_CENTS
    const correction = correctionCents === null ? null : fromMoneyCents(correctionCents)
    const correctionColor =
        correctionCents === null || correctionCents === 0n
            ? 'text-muted-foreground'
            : correctionCents > 0n
              ? 'text-success'
              : 'text-destructive'
    const isBusy = isPending || isSubmitting

    useEffect(() => {
        if (!open) reset({ actualBalance: String(currentBalance), note: '' })
    }, [currentBalance, open, reset])

    const submit = handleSubmit(async (values) => {
        await onSubmit({
            actualBalance: values.actualBalance,
            note: values.note || null,
        })
    })

    return (
        <FormDrawer
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && isBusy) return
                onOpenChange(nextOpen)
            }}
            preventClose={isBusy}
            title="Adjust balance"
            description="The final correction is calculated from the latest server-side balance."
            closeLabel="Close balance adjustment"
            className="lg:max-w-md"
        >
            <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit} noValidate>
                <DrawerBody className="space-y-5 py-4">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">{accountName}</p>
                        <p className="text-sm text-muted-foreground">Current persisted balance</p>
                        <p className="text-2xl font-semibold tabular-nums">
                            {formatCurrency(currentBalance)}
                        </p>
                    </div>

                    <Controller
                        name="actualBalance"
                        control={control}
                        render={({ field, fieldState }) => (
                            <CurrencyInput
                                id={actualBalanceId}
                                name={field.name}
                                ref={field.ref}
                                value={field.value === null ? null : String(field.value)}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                label="Actual balance"
                                currency="CAD"
                                locale="fr-CA"
                                required
                                allowNegative
                                min={`-${MAX_MONEY_AMOUNT}`}
                                max={MAX_MONEY_AMOUNT}
                                disabled={isBusy}
                                error={fieldState.error?.message}
                            />
                        )}
                    />

                    <div aria-live="polite" aria-atomic="true">
                        <p className="text-sm font-medium text-foreground">
                            Signed balance correction
                        </p>
                        <p
                            className={`mt-1 text-xl font-semibold tabular-nums ${correctionColor}`}
                            data-testid="balance-correction-preview"
                        >
                            {correction === null ? '—' : formatSignedCurrency(correction)}
                        </p>
                        {correctionCents !== null && !correctionIsSupported ? (
                            <p role="alert" className="mt-1 text-sm text-destructive">
                                The correction exceeds the supported monetary range.
                            </p>
                        ) : null}
                    </div>

                    <TextareaField
                        id={noteId}
                        label="Note (optional)"
                        maxLength={500}
                        rows={3}
                        placeholder="Bank statement reconciliation"
                        error={errors.note?.message}
                        disabled={isBusy}
                        {...register('note')}
                    />

                    <p className="text-sm text-muted-foreground">
                        Balance corrections do not affect your income, expenses or budgets.
                    </p>
                    <FormError message={errorMessage} />
                </DrawerBody>
                <DrawerFooter className="mt-0 sm:flex-col-reverse">
                    <Button
                        type="submit"
                        className="w-full"
                        isLoading={isBusy}
                        loadingText="Adjusting balance..."
                        disabled={!isValid || !correctionIsSupported || correctionCents === 0n}
                    >
                        Adjust balance
                    </Button>
                </DrawerFooter>
            </form>
        </FormDrawer>
    )
}

export default AccountBalanceAdjustmentDialog
