import { describe, expect, it } from 'vitest'
import { createAccount } from '@/test/fixtures/domain'
import { calculateAccountsSummary } from './calculate-accounts-summary'

describe('calculateAccountsSummary', () => {
    it('sums positive and negative balances independently using integer cents', () => {
        const accounts = [
            createAccount({ currentBalance: 0.1 }),
            createAccount({ id: 'positive', currentBalance: 0.2 }),
            createAccount({ id: 'another-positive', currentBalance: 30 }),
            createAccount({ id: 'negative', currentBalance: -20.15 }),
            createAccount({ id: 'another-negative', currentBalance: -0.05 }),
        ]

        expect(calculateAccountsSummary(accounts)).toEqual({
            netBalance: 10.1,
            positiveBalances: 30.3,
            negativeBalances: -20.2,
            savingsGoalProgress: 0,
        })
    })

    it('excludes archived accounts from every total', () => {
        const activeAccount = createAccount({ currentBalance: 15.25, goal: 100 })
        const archivedGoal = createAccount({
            id: 'archived-goal',
            currentBalance: 500,
            goal: 1000,
            isArchived: true,
        })

        expect(calculateAccountsSummary([activeAccount, archivedGoal])).toEqual({
            netBalance: 15.25,
            positiveBalances: 15.25,
            negativeBalances: 0,
            savingsGoalProgress: 15.25,
        })
    })

    it('calculates weighted goal progress from eligible balances and goals', () => {
        const accounts = [
            createAccount({ id: 'first', currentBalance: 100.25, goal: 200.5 }),
            createAccount({ id: 'second', currentBalance: 1000, goal: 10000 }),
            createAccount({ id: 'no-goal', currentBalance: 9000 }),
        ]

        expect(calculateAccountsSummary(accounts).savingsGoalProgress).toBe(10.78)
    })

    it('preserves negative goal-account balances and returns zeros for no accounts', () => {
        expect(
            calculateAccountsSummary([createAccount({ currentBalance: -10, goal: 100 })]),
        ).toEqual({
            netBalance: -10,
            positiveBalances: 0,
            negativeBalances: -10,
            savingsGoalProgress: -10,
        })
        expect(calculateAccountsSummary([])).toEqual({
            netBalance: 0,
            positiveBalances: 0,
            negativeBalances: 0,
            savingsGoalProgress: 0,
        })
    })
})
