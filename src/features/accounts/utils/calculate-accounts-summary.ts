import type { Account } from '@/features/accounts/types/account.types'
import { fromMoneyCents, toMoneyCents } from '@/shared/money'

export type AccountsSummaryValues = {
    netBalance: number
    assets: number
    liabilities: number
    savings: number
}

export const calculateAccountsSummary = (accounts: Account[]): AccountsSummaryValues => {
    let netBalanceCents = 0n
    let assetsCents = 0n
    let liabilitiesCents = 0n
    let savingsCents = 0n

    for (const account of accounts) {
        if (account.isArchived) continue

        const balanceCents = toMoneyCents(account.currentBalance)
        netBalanceCents += balanceCents

        if (balanceCents > 0n) assetsCents += balanceCents
        if (balanceCents < 0n) liabilitiesCents -= balanceCents
        if (account.type === 'SAVINGS') savingsCents += balanceCents
    }

    return {
        netBalance: fromMoneyCents(netBalanceCents),
        assets: fromMoneyCents(assetsCents),
        liabilities: fromMoneyCents(liabilitiesCents),
        savings: fromMoneyCents(savingsCents),
    }
}
