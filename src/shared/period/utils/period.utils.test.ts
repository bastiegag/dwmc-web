import { describe, expect, it } from 'vitest'
import {
    formatPeriodLabel,
    getNextPeriod,
    getPeriodRange,
    getPreviousPeriod,
    isValidCustomRange,
    isValidPeriod,
    toTransactionQueryParams,
} from './period.utils'

describe('period utilities', () => {
    it('uses Monday-to-Sunday calendar weeks across month and year boundaries', () => {
        const period = { mode: 'weekly', anchorDate: '2026-01-01' } as const

        expect(getPeriodRange(period)).toEqual({
            startDate: '2025-12-29',
            endDate: '2026-01-04',
        })
        expect(formatPeriodLabel(period)).toBe('Dec 29, 2025 – Jan 4, 2026')
        expect(getPreviousPeriod(period)).toEqual({
            mode: 'weekly',
            anchorDate: '2025-12-22',
        })
        expect(getNextPeriod(period)).toEqual({
            mode: 'weekly',
            anchorDate: '2026-01-05',
        })
    })

    it('uses date-only values and respects leap-year month boundaries', () => {
        const period = { mode: 'monthly', month: '2024-02' } as const

        expect(getPeriodRange(period)).toEqual({
            startDate: '2024-02-01',
            endDate: '2024-02-29',
        })
        expect(formatPeriodLabel(period)).toBe('February 2024')
    })

    it('navigates months across calendar years using existing month conventions', () => {
        const period = { mode: 'monthly', month: '2026-01' } as const

        expect(getPreviousPeriod(period)).toEqual({ mode: 'monthly', month: '2025-12' })
        expect(getNextPeriod(period)).toEqual({ mode: 'monthly', month: '2026-02' })
        expect(toTransactionQueryParams(period)).toEqual({ month: '2026-01' })
    })

    it('uses January-through-December yearly ranges and moves by one year', () => {
        const period = { mode: 'yearly', year: 2024 } as const

        expect(getPeriodRange(period)).toEqual({
            startDate: '2024-01-01',
            endDate: '2024-12-31',
        })
        expect(formatPeriodLabel(period)).toBe('2024')
        expect(getPreviousPeriod(period)).toEqual({ mode: 'yearly', year: 2023 })
        expect(getNextPeriod(period)).toEqual({ mode: 'yearly', year: 2025 })
        expect(toTransactionQueryParams(period)).toEqual({
            startDate: '2024-01-01',
            endDate: '2024-12-31',
        })
    })

    it('validates and formats custom date-only ranges', () => {
        const period = {
            mode: 'custom',
            startDate: '2026-11-05',
            endDate: '2026-11-22',
        } as const

        expect(isValidCustomRange(period.startDate, period.endDate)).toBe(true)
        expect(isValidCustomRange('2026-11-23', '2026-11-22')).toBe(false)
        expect(isValidCustomRange('2026-02-30', '2026-03-01')).toBe(false)
        expect(isValidPeriod(period)).toBe(true)
        expect(formatPeriodLabel(period)).toBe('Nov 5 – Nov 22, 2026')
        expect(getPreviousPeriod(period)).toBeNull()
        expect(getNextPeriod(period)).toBeNull()
        expect(toTransactionQueryParams(period)).toEqual({
            startDate: '2026-11-05',
            endDate: '2026-11-22',
        })
    })

    it('does not map invalid custom ranges to transaction query parameters', () => {
        expect(() =>
            toTransactionQueryParams({
                mode: 'custom',
                startDate: '2026-11-23',
                endDate: '2026-11-22',
            }),
        ).toThrow(RangeError)
    })
})
