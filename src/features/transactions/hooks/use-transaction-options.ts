import { useMemo } from 'react'

import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'

export const useTransactionOptions = () => {
    const accountsQuery = useAccounts()
    const sectionsQuery = useSections()
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )

    return { accountsQuery, sectionsQuery, sectionColorsById }
}
