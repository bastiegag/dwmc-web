import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Period } from '@/shared/period'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import {
    buildTransactionSearchParams,
    normalizeTransactionFilterValues,
    parseTransactionUrlState,
} from '@/features/transactions/utils/transaction-url-state'

export const useTransactionUrlState = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const { period, filters } = useMemo(
        () => parseTransactionUrlState(searchParams),
        [searchParams],
    )

    const commit = useCallback(
        (nextPeriod: Period, nextFilters: TransactionFilterValues) => {
            setSearchParams(
                buildTransactionSearchParams(
                    searchParams,
                    nextPeriod,
                    normalizeTransactionFilterValues(nextFilters),
                ),
            )
        },
        [searchParams, setSearchParams],
    )

    return { period, filters, commit }
}
