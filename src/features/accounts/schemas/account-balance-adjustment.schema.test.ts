import { describe, expect, it } from 'vitest'
import { accountBalanceAdjustmentFormSchema } from './account-balance-adjustment.schema'

describe('account balance adjustment form schema', () => {
    it.each(['0', '-0.25', '9999999999.99'])('accepts supported balance %s', (value) => {
        expect(
            accountBalanceAdjustmentFormSchema.safeParse({ actualBalance: value, note: '' })
                .success,
        ).toBe(true)
    })

    it.each(['', '1.234', '10000000000', '-10000000000'])(
        'rejects invalid actual balance %s',
        (value) => {
            expect(
                accountBalanceAdjustmentFormSchema.safeParse({ actualBalance: value, note: '' })
                    .success,
            ).toBe(false)
        },
    )

    it('trims notes and enforces the backend length limit', () => {
        expect(
            accountBalanceAdjustmentFormSchema.parse({
                actualBalance: '-2.5',
                note: '  statement  ',
            }),
        ).toEqual({ actualBalance: -2.5, note: 'statement' })
        expect(
            accountBalanceAdjustmentFormSchema.safeParse({
                actualBalance: 0,
                note: 'x'.repeat(501),
            }).success,
        ).toBe(false)
    })
})
