import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import AccountCard from '@/features/accounts/components/AccountCard'
import { createAccount } from '@/test/fixtures/domain'
import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName } from '@/shared/semantic-colors'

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
        expect(screen.queryByRole('button', { name: /Archive/ })).not.toBeInTheDocument()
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
            type: 'SAVINGS',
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
        expect(screen.getByText('100% complete')).toBeInTheDocument()
    })

    it('does not show savings details for other account types or invalid goals', () => {
        const regularAccount = createAccount({ type: 'CHECKING', goal: 500 })
        const noGoal = createAccount({ type: 'SAVINGS', goal: 0 })

        render(
            <>
                <AccountCard account={regularAccount} onEdit={vi.fn()} />
                <AccountCard account={noGoal} onEdit={vi.fn()} />
            </>,
        )

        expect(screen.queryByText('Savings goal')).not.toBeInTheDocument()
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
})
