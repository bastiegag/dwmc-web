import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { renderMonthAwareNavigation, screen } from '@/test/utils/render'
import { AppBottomNavigation } from '@/components/layout'

describe('AppBottomNavigation', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows Home, Transactions, Budgets, and Accounts', async () => {
        const user = userEvent.setup()

        renderMonthAwareNavigation(<AppBottomNavigation />, '2026-06')

        expect(screen.getAllByRole('link')).toHaveLength(4)
        expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/dashboard')
        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'href',
            '/transactions',
        )
        expect(screen.queryByRole('link', { name: 'Tools' })).not.toBeInTheDocument()

        await user.click(screen.getByRole('link', { name: /budgets/i }))

        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
    })

    it('activates Transactions for both Overview and History routes', () => {
        renderMonthAwareNavigation(<AppBottomNavigation />, '2026-06', '/transactions/list')

        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'aria-current',
            'page',
        )
    })

    it('preserves transaction period and filters without History pagination', () => {
        renderMonthAwareNavigation(
            <AppBottomNavigation />,
            '2026-06',
            '/transactions/list?period=weekly&week=2026-06-29&search=coffee&page=3',
        )

        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'href',
            '/transactions?period=weekly&week=2026-06-29&search=coffee',
        )
    })
})
