import type { FinanceIconName } from '@/shared/finance-icons'
import type { SemanticColor } from '@/shared/semantic-colors'

export type AccountType =
    'CHECKING' | 'SAVINGS' | 'CREDIT_CARD' | 'CASH' | 'INVESTMENT' | 'LOAN' | 'OTHER'

export type Account = {
    id: string
    name: string
    type: AccountType
    startingBalance: number
    currentBalance: number
    goal: number | null
    color: SemanticColor
    icon: FinanceIconName
    isArchived: boolean
    createdAt: string
    updatedAt: string
}

export type CreateAccountPayload = {
    name: string
    type?: AccountType
    startingBalance?: number
    goal?: number | null
    color: SemanticColor
    icon: FinanceIconName
}

export type UpdateAccountPayload = {
    name?: string
    type?: AccountType
    startingBalance?: number
    goal?: number | null
    color?: SemanticColor
    icon?: FinanceIconName
    isArchived?: boolean
}

export type GetAccountsParams = {
    type?: AccountType
    includeArchived?: boolean
}

export type AccountBalanceAdjustment = {
    id: string
    accountId: string
    amount: number
    previousBalance: number
    resultingBalance: number
    note: string | null
    createdAt: string
}

export type CreateAccountBalanceAdjustmentPayload = {
    actualBalance: number
    note?: string | null
}

export type AccountBalanceAdjustmentResult = {
    adjustment: AccountBalanceAdjustment | null
    currentBalance: number
    noOp: boolean
}

export type AccountBalanceAdjustmentHistoryResponse = {
    data: AccountBalanceAdjustment[]
    meta: {
        page: number
        pageSize: number
        total: number
        totalPages: number
    }
}

export type GetAccountBalanceAdjustmentsParams = {
    page?: number
    pageSize?: number
}
