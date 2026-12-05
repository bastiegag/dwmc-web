import { formatLocalDate, isValidDateOnly } from '@/shared/date'

const transactionDateKey = (userId: string, month: string) => `last-tx-date:${userId}:${month}`

type TransactionDateStorage = Pick<Storage, 'getItem' | 'setItem'>

export const isValidTransactionDate = (value: string | null | undefined): value is string => {
    return Boolean(value && isValidDateOnly(value))
}

export const getRememberedTransactionDate = (
    userId: string | null | undefined,
    month: string,
    storage: TransactionDateStorage = localStorage,
) => {
    if (!userId) return null

    const value = storage.getItem(transactionDateKey(userId, month))
    return isValidTransactionDate(value) && value.startsWith(`${month}-`) ? value : null
}

export const getRememberedTransactionDateInRange = (
    userId: string | null | undefined,
    startDate: string,
    endDate: string,
    storage: TransactionDateStorage = localStorage,
) => {
    if (!userId || !isValidTransactionDate(startDate) || !isValidTransactionDate(endDate)) {
        return null
    }
    if (startDate > endDate) return null

    const startYear = Number(startDate.slice(0, 4))
    const startMonth = Number(startDate.slice(5, 7))
    const endYear = Number(endDate.slice(0, 4))
    const endMonth = Number(endDate.slice(5, 7))
    const monthCount = (endYear - startYear) * 12 + endMonth - startMonth + 1
    const months = new Set([startDate.slice(0, 7), endDate.slice(0, 7)])

    if (monthCount <= 12) {
        for (let offset = 0; offset < monthCount; offset += 1) {
            const monthIndex = startMonth - 1 + offset
            const year = startYear + Math.floor(monthIndex / 12)
            const month = String((monthIndex % 12) + 1).padStart(2, '0')
            months.add(`${String(year).padStart(4, '0')}-${month}`)
        }
    } else {
        const currentMonth = formatLocalDate().slice(0, 7)
        if (currentMonth >= startDate.slice(0, 7) && currentMonth <= endDate.slice(0, 7)) {
            months.add(currentMonth)
        }
    }

    const matchingDates = [...months]
        .map((month) => getRememberedTransactionDate(userId, month, storage))
        .filter((date): date is string => Boolean(date && date >= startDate && date <= endDate))
        .sort()
    return matchingDates[matchingDates.length - 1] ?? null
}

export const rememberTransactionDate = (
    userId: string | null | undefined,
    month: string,
    date: string,
    storage: TransactionDateStorage = localStorage,
) => {
    if (!userId || !isValidTransactionDate(date) || !date.startsWith(`${month}-`)) return

    storage.setItem(transactionDateKey(userId, month), date)
}

export { transactionDateKey }
