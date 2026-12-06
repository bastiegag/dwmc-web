import { z } from 'zod'
import { isSupportedMoneyAmount } from '@/shared/money'

const actualBalanceSchema = z
    .union([z.number(), z.string(), z.null()])
    .refine(
        (value) => value !== null && isSupportedMoneyAmount(value),
        'Actual balance must have at most 2 decimal places and be within the supported range',
    )
    .transform(Number)
    .pipe(z.number().finite())

export const accountBalanceAdjustmentFormSchema = z.object({
    actualBalance: actualBalanceSchema,
    note: z.string().trim().max(500, 'Note must be 500 characters or fewer'),
})

export type AccountBalanceAdjustmentFormInput = z.input<typeof accountBalanceAdjustmentFormSchema>
export type AccountBalanceAdjustmentFormValues = z.output<typeof accountBalanceAdjustmentFormSchema>
