import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Account } from '@/features/accounts/types/account.types'
import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen } from '@/test/utils/render'
import { AccountSelectionField } from './AccountSelectionField'

const accounts: Account[] = [
    {
        id: 'checking',
        name: 'Checking',
        type: 'CHECKING',
        startingBalance: 0,
        currentBalance: 0,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'savings',
        name: 'Savings',
        type: 'SAVINGS',
        startingBalance: 0,
        currentBalance: 0,
        goal: null,
        color: 'success',
        icon: 'piggy-bank',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'archived',
        name: 'Old account',
        type: 'CHECKING',
        startingBalance: 0,
        currentBalance: 0,
        goal: null,
        color: 'secondary',
        icon: 'wallet',
        isArchived: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
]

describe('AccountSelectionField', () => {
    it('searches and selects an account in a mobile drawer while locking archived choices', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onValueChange = vi.fn()
        render(
            <AccountSelectionField
                id="account"
                label="Account"
                accounts={accounts}
                value="checking"
                onValueChange={onValueChange}
            />,
        )
        const trigger = screen.getByRole('button', { name: 'Account: Checking' })
        expect(trigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-xl')).toHaveClass('bg-primary')

        await user.click(trigger)
        await screen.findByRole('dialog', { name: 'Select account' })
        expect(screen.getByRole('radio', { name: 'Old account (archived)' })).toBeDisabled()
        await user.type(screen.getByRole('searchbox', { name: 'Search accounts' }), 'sav')
        await user.click(screen.getByRole('radio', { name: 'Savings' }))

        expect(onValueChange).toHaveBeenCalledWith('savings')
        expect(screen.queryByRole('dialog', { name: 'Select account' })).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
        restoreMatchMedia()
    })
})
