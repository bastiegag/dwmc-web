import { useMemo } from 'react'
import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'

export const useTransactionOptions = (includeArchived = false) => {
    const accountsQuery = useAccounts({ includeArchived })
    const sectionsQuery = useSections({ includeArchived })
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )

    return { accountsQuery, sectionsQuery, sectionColorsById }
}
