import { describe, expect, it } from 'vitest'
import { createAccount } from '@/test/fixtures/domain'
import { calculateAccountsSummary } from './calculate-accounts-summary'

describe('calculateAccountsSummary', () => {
    it('sums signed balances in cents without inferring liabilities from account type', () => {
        const accounts = [
            createAccount({ type: 'CHECKING', currentBalance: 0.1 }),
            createAccount({
                id: 'savings',
                type: 'SAVINGS',
                currentBalance: 0.2,
            }),
            createAccount({
                id: 'credit-card-credit',
                type: 'CREDIT_CARD',
                currentBalance: 30,
            }),
            createAccount({
                id: 'loan-debit',
                type: 'LOAN',
                currentBalance: -20.15,
            }),
            createAccount({
                id: 'other-debit',
                type: 'OTHER',
                currentBalance: -0.05,
            }),
        ]

        expect(calculateAccountsSummary(accounts)).toEqual({
            netBalance: 10.1,
            assets: 30.3,
            liabilities: 20.2,
            savings: 0.2,
        })
    })

    it('excludes archived accounts from every total', () => {
        const activeAccount = createAccount({ currentBalance: 15.25 })
        const archivedSavings = createAccount({
            id: 'archived-savings',
            type: 'SAVINGS',
            currentBalance: 500,
            isArchived: true,
        })

        expect(calculateAccountsSummary([activeAccount, archivedSavings])).toEqual({
            netBalance: 15.25,
            assets: 15.25,
            liabilities: 0,
            savings: 0,
        })
    })

    it('preserves negative net and savings balances and returns zeros for no accounts', () => {
        const accounts = [
            createAccount({ id: 'checking', currentBalance: -25.5 }),
            createAccount({ id: 'savings', type: 'SAVINGS', currentBalance: -10 }),
        ]

        expect(calculateAccountsSummary(accounts)).toEqual({
            netBalance: -35.5,
            assets: 0,
            liabilities: 35.5,
            savings: -10,
        })
        expect(calculateAccountsSummary([])).toEqual({
            netBalance: 0,
            assets: 0,
            liabilities: 0,
            savings: 0,
        })
    })
})
