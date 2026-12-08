import { useCallback, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import {
    buildTransactionSearchParams,
    normalizeTransactionFilterValues,
    normalizeLegacyTransactionSearchParams,
    parseTransactionUrlState,
} from '@/features/transactions/utils/transaction-url-state'

export const useTransactionUrlState = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const normalizedLegacySearchParams = useMemo(
        () => normalizeLegacyTransactionSearchParams(searchParams),
        [searchParams],
    )
    const currentSearchParams = normalizedLegacySearchParams ?? searchParams
    const { month, filters } = useMemo(
        () => parseTransactionUrlState(currentSearchParams),
        [currentSearchParams],
    )

    useEffect(() => {
        if (normalizedLegacySearchParams) {
            setSearchParams(normalizedLegacySearchParams, { replace: true })
        }
    }, [normalizedLegacySearchParams, setSearchParams])

    const commit = useCallback(
        (nextMonth: string, nextFilters: TransactionFilterValues) => {
            setSearchParams(
                buildTransactionSearchParams(
                    searchParams,
                    nextMonth,
                    normalizeTransactionFilterValues(nextFilters),
                ),
            )
        },
        [searchParams, setSearchParams],
    )

    return { month, filters, commit }
}
