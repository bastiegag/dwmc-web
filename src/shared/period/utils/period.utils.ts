import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns'
import { addMonths, formatMonthLabel, isValidMonth } from '@/shared/month/utils/month.utils'
import { formatLocalDate, isValidDateOnly, parseDateOnly } from '@/shared/date'
import type {
    Period,
    PeriodRange,
    TransactionPeriodQueryParams,
} from '@/shared/period/types/period.types'

const formatYearDate = (year: number, month: string, day: string) =>
    `${String(year).padStart(4, '0')}-${month}-${day}`

const isValidYear = (year: number) =>
    Number.isInteger(year) &&
    year >= 1 &&
    year <= 9999 &&
    isValidDateOnly(formatYearDate(year, '01', '01')) &&
    isValidDateOnly(formatYearDate(year, '12', '31'))

export const isValidCustomRange = (startDate: string, endDate: string): boolean =>
    isValidDateOnly(startDate) && isValidDateOnly(endDate) && startDate <= endDate

export const isValidPeriod = (period: Period): boolean => {
    switch (period.mode) {
        case 'weekly':
            return isValidDateOnly(period.anchorDate)
        case 'monthly':
            return isValidMonth(period.month)
        case 'yearly':
            return isValidYear(period.year)
        case 'custom':
            return isValidCustomRange(period.startDate, period.endDate)
    }
}

const assertValidPeriod = (period: Period) => {
    if (!isValidPeriod(period)) throw new RangeError('Invalid period.')
}

export const getPeriodRange = (period: Period): PeriodRange => {
    assertValidPeriod(period)

    switch (period.mode) {
        case 'weekly': {
            const date = parseDateOnly(period.anchorDate)
            return {
                startDate: formatLocalDate(startOfWeek(date, { weekStartsOn: 1 })),
                endDate: formatLocalDate(endOfWeek(date, { weekStartsOn: 1 })),
            }
        }
        case 'monthly': {
            const date = parseDateOnly(`${period.month}-01`)
            return {
                startDate: formatLocalDate(startOfMonth(date)),
                endDate: formatLocalDate(endOfMonth(date)),
            }
        }
        case 'yearly':
            return {
                startDate: formatYearDate(period.year, '01', '01'),
                endDate: formatYearDate(period.year, '12', '31'),
            }
        case 'custom':
            return { startDate: period.startDate, endDate: period.endDate }
    }
}

const formatDateRangeLabel = (range: PeriodRange) => {
    const start = parseDateOnly(range.startDate)
    const end = parseDateOnly(range.endDate)
    const startFormat = start.getFullYear() === end.getFullYear() ? 'MMM d' : 'MMM d, yyyy'
    return `${format(start, startFormat)} – ${format(end, 'MMM d, yyyy')}`
}

export const formatPeriodLabel = (period: Period): string => {
    assertValidPeriod(period)

    switch (period.mode) {
        case 'monthly':
            return formatMonthLabel(period.month, 'en-CA')
        case 'yearly':
            return String(period.year)
        case 'weekly':
        case 'custom':
            return formatDateRangeLabel(getPeriodRange(period))
    }
}

export const getPreviousPeriod = (period: Period): Period | null => {
    assertValidPeriod(period)

    switch (period.mode) {
        case 'custom':
            return null
        case 'monthly':
            return { mode: 'monthly', month: addMonths(period.month, -1) }
        case 'yearly':
            return period.year > 1 ? { mode: 'yearly', year: period.year - 1 } : null
        case 'weekly': {
            const range = getPeriodRange(period)
            return {
                mode: 'weekly',
                anchorDate: formatLocalDate(addDays(parseDateOnly(range.startDate), -7)),
            }
        }
    }
}

export const getNextPeriod = (period: Period): Period | null => {
    assertValidPeriod(period)

    switch (period.mode) {
        case 'custom':
            return null
        case 'monthly':
            return { mode: 'monthly', month: addMonths(period.month, 1) }
        case 'yearly':
            return period.year < 9999 ? { mode: 'yearly', year: period.year + 1 } : null
        case 'weekly': {
            const range = getPeriodRange(period)
            return {
                mode: 'weekly',
                anchorDate: formatLocalDate(addDays(parseDateOnly(range.startDate), 7)),
            }
        }
    }
}

export const toTransactionQueryParams = (period: Period): TransactionPeriodQueryParams => {
    assertValidPeriod(period)
    if (period.mode === 'monthly') return { month: period.month }
    return getPeriodRange(period)
}
