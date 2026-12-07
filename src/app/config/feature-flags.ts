export const FEATURE_FLAGS = {
    accountBalanceAdjustments: import.meta.env.VITE_ACCOUNT_BALANCE_ADJUSTMENTS === 'true',
} as const
