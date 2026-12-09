import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import AccountCard from '@/features/accounts/components/AccountCard'
import type { Account } from '@/features/accounts/types/account.types'

import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName } from '@/shared/semantic-colors'
import { createAccount } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

describe('AccountCard', () => {
    it('shows the current balance, a semantic rounded-square icon, and opens edit on click', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const account = createAccount({ icon: 'wallet', color: 'success' })
        const { container } = render(<AccountCard account={account} onEdit={onEdit} />)

        const trigger = screen.getByRole('button', { name: `Edit ${account.name}` })
        expect(screen.getByRole('heading', { name: account.name })).toBeInTheDocument()
        expect(container.querySelector('.lucide-wallet')).toBeInTheDocument()
        const badge = container.querySelector('.rounded-2xl')
        expect(badge).toHaveClass(getSemanticColorClassName(account.color) ?? '')
        expect(badge).not.toHaveClass('rounded-full')
        expect(screen.getByText(/1\s*250,75/)).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument()
        expect(screen.queryByText(/^Edit$/)).not.toBeInTheDocument()

        await user.click(trigger)
        expect(onEdit).toHaveBeenCalledWith(account)
    })

    it('supports Enter and Space activation without duplicate edits', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const account = createAccount()

        render(<AccountCard account={account} onEdit={onEdit} />)

        const trigger = screen.getByRole('button', { name: `Edit ${account.name}` })
        trigger.focus()
        await user.keyboard('{Enter}')
        expect(onEdit).toHaveBeenCalledTimes(1)
        await user.keyboard(' ')
        expect(onEdit).toHaveBeenCalledTimes(2)
    })

    it('renders savings goal progress clamped to 100 percent', () => {
        const account = createAccount({
            goal: 100,
            currentBalance: 150,
        })

        render(<AccountCard account={account} onEdit={vi.fn()} />)

        expect(screen.getByText('Savings goal')).toBeInTheDocument()
        expect(screen.getByText(/100,00/)).toBeInTheDocument()
        expect(
            screen.getByRole('progressbar', {
                name: `Progress toward savings goal for ${account.name}`,
            }),
        ).toHaveAttribute('aria-valuetext', '100% complete')
        expect(screen.queryByText('100% complete')).not.toBeInTheDocument()
    })

    it('shows goals on any account and omits invalid or absent goals', () => {
        const accountWithGoal = createAccount({ goal: 500 })
        const noGoal = createAccount({ id: 'no-goal', goal: null })
        const invalidGoal = createAccount({ id: 'invalid-goal', goal: 0 })

        render(
            <>
                <AccountCard account={accountWithGoal} onEdit={vi.fn()} />
                <AccountCard account={noGoal} onEdit={vi.fn()} />
                <AccountCard account={invalidGoal} onEdit={vi.fn()} />
            </>,
        )

        expect(screen.getAllByText('Savings goal')).toHaveLength(1)
    })

    it('formats negative and large balances and preserves long account names', () => {
        const account = createAccount({
            name: 'A very long account name for responsive layout validation',
            currentBalance: -1234567.89,
        })
        const zeroAccount = createAccount({ name: 'Zero balance', currentBalance: 0 })

        render(
            <>
                <AccountCard account={account} onEdit={vi.fn()} />
                <AccountCard account={zeroAccount} onEdit={vi.fn()} />
            </>,
        )

        expect(
            screen.getByRole('heading', {
                name: 'A very long account name for responsive layout validation',
            }),
        ).toBeInTheDocument()
        expect(screen.getByText(/-1\s*234\s*567,89/)).toBeInTheDocument()
        expect(screen.getByText(/0,00/)).toBeInTheDocument()
    })

    it('uses the existing icon registry for account icons', () => {
        expect(getFinanceIconOption('unknown-icon')).toBeUndefined()
    })

    it('resolves account icons and colors independently and falls back for invalid values', () => {
        const validColorWithInvalidIcon = createAccount({
            name: 'Invalid icon',
            icon: 'unknown-icon' as Account['icon'],
            color: 'success',
        })
        const validIconWithInvalidColor = createAccount({
            name: 'Invalid color',
            icon: 'wallet',
            color: 'unknown-color' as Account['color'],
        })

        const { container } = render(
            <>
                <AccountCard account={validColorWithInvalidIcon} onEdit={vi.fn()} />
                <AccountCard account={validIconWithInvalidColor} onEdit={vi.fn()} />
            </>,
        )

        const iconBadges = container.querySelectorAll('.rounded-2xl')
        expect(iconBadges[0]).toHaveClass('bg-success')
        expect(iconBadges[1]).toHaveClass('bg-muted')
        expect(container.querySelector('.lucide-wallet')).toBeInTheDocument()
    })

    it('uses semantic progress colors and a token-based tint for valid savings goals', () => {
        const account = createAccount({
            goal: 1000,
            currentBalance: -25,
            color: 'secondary',
        })

        render(<AccountCard account={account} onEdit={vi.fn()} />)

        const progress = screen.getByRole('progressbar', {
            name: `Progress toward savings goal for ${account.name}`,
        })
        expect(progress).toHaveAttribute('aria-valuetext', '0% complete')
        expect(progress).toHaveClass('h-1.5')
        expect(progress.querySelector('.progress-stripe')).toHaveClass('bg-secondary')
    })
})
