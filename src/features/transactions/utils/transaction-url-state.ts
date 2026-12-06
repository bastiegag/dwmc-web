import { getCurrentMonth, isValidMonth } from '@/shared/month/utils/month.utils'
import {
    getPeriodRange,
    isValidCustomRange,
    isValidPeriod,
    toTransactionQueryParams,
} from '@/shared/period'
import type { Period } from '@/shared/period'
import type {
    GetTransactionsParams,
    TransactionFilterValues,
    TransactionType,
} from '@/features/transactions/types/transaction.types'

export const TRANSACTION_SEARCH_MAX_LENGTH = 120

const controlledSearchParams = [
    'month',
    'period',
    'week',
    'year',
    'startDate',
    'endDate',
    'search',
    'type',
    'accountId',
    'categoryId',
    'page',
]

const isTransactionType = (value: string | null): value is TransactionType =>
    value === 'INCOME' || value === 'EXPENSE' || value === 'TRANSFER'

export const normalizeTransactionFilterValues = (
    filters: TransactionFilterValues,
): TransactionFilterValues => {
    const search = filters.search.trim()
    const accountId = filters.accountId?.trim()
    const categoryId = filters.categoryId?.trim()
    const type = filters.type && isTransactionType(filters.type) ? filters.type : undefined

    return {
        search,
        ...(type ? { type } : {}),
        ...(accountId ? { accountId } : {}),
        ...(categoryId ? { categoryId } : {}),
    }
}

const getFallbackPeriod = (searchParams: URLSearchParams): Period => {
    const month = searchParams.get('month')
    return {
        mode: 'monthly',
        month: isValidMonth(month) ? month : getCurrentMonth(),
    }
}

const getPeriodFromSearchParams = (searchParams: URLSearchParams): Period => {
    const mode = searchParams.get('period')

    if (mode === null || mode === 'monthly') return getFallbackPeriod(searchParams)

    if (mode === 'weekly') {
        const week = searchParams.get('week')
        if (week) {
            const period = { mode: 'weekly', anchorDate: week } as const
            if (isValidPeriod(period) && getPeriodRange(period).startDate === week) return period
        }
    }

    if (mode === 'yearly') {
        const year = searchParams.get('year')
        if (year && /^\d{4}$/.test(year)) {
            const period = { mode: 'yearly', year: Number(year) } as const
            if (isValidPeriod(period)) return period
        }
    }

    if (mode === 'custom') {
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        if (startDate && endDate && isValidCustomRange(startDate, endDate)) {
            return { mode: 'custom', startDate, endDate }
        }
    }

    return getFallbackPeriod(searchParams)
}

export const parseTransactionUrlState = (searchParams: URLSearchParams) => {
    const rawSearch = searchParams.get('search')?.trim() ?? ''
    const rawAccountId = searchParams.get('accountId')?.trim()
    const rawCategoryId = searchParams.get('categoryId')?.trim()
    const rawType = searchParams.get('type')

    const filters = normalizeTransactionFilterValues({
        search: rawSearch.length <= TRANSACTION_SEARCH_MAX_LENGTH ? rawSearch : '',
        ...(isTransactionType(rawType) ? { type: rawType } : {}),
        ...(rawAccountId ? { accountId: rawAccountId } : {}),
        ...(rawCategoryId ? { categoryId: rawCategoryId } : {}),
    })

    return {
        period: getPeriodFromSearchParams(searchParams),
        filters,
    }
}

export const buildTransactionSearchParams = (
    current: URLSearchParams,
    period: Period,
    filters: TransactionFilterValues,
): URLSearchParams => {
    if (!isValidPeriod(period)) throw new RangeError('Invalid transaction period.')

    const searchParams = new URLSearchParams(current)
    controlledSearchParams.forEach((key) => searchParams.delete(key))

    switch (period.mode) {
        case 'monthly':
            searchParams.set('month', period.month)
            break
        case 'weekly':
            searchParams.set('period', 'weekly')
            searchParams.set('week', getPeriodRange(period).startDate)
            break
        case 'yearly':
            searchParams.set('period', 'yearly')
            searchParams.set('year', String(period.year).padStart(4, '0'))
            break
        case 'custom':
            searchParams.set('period', 'custom')
            searchParams.set('startDate', period.startDate)
            searchParams.set('endDate', period.endDate)
            break
    }

    const normalizedFilters = normalizeTransactionFilterValues(filters)
    if (normalizedFilters.search) searchParams.set('search', normalizedFilters.search)
    if (normalizedFilters.type) searchParams.set('type', normalizedFilters.type)
    if (normalizedFilters.accountId) searchParams.set('accountId', normalizedFilters.accountId)
    if (normalizedFilters.categoryId) searchParams.set('categoryId', normalizedFilters.categoryId)

    return searchParams
}

export const getTransactionNavigationSearch = (search: string): string => {
    const current = new URLSearchParams(search)
    const { period, filters } = parseTransactionUrlState(current)
    const normalized = buildTransactionSearchParams(current, period, filters).toString()
    return normalized ? `?${normalized}` : ''
}

export const toTransactionRequestParams = (
    period: Period,
    filters: TransactionFilterValues,
    page: number,
): GetTransactionsParams => ({
    ...toTransactionQueryParams(period),
    ...normalizeTransactionFilterValues(filters),
    page,
})

export const getTransactionUrlStateKey = (
    period: Period,
    filters: TransactionFilterValues,
): string => JSON.stringify([period, normalizeTransactionFilterValues(filters)])
