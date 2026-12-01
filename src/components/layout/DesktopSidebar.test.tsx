import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { MonthLocationProbe, render, renderMonthAwareNavigation, screen } from '@/test/utils/render'
import { DesktopSidebar } from '@/components/layout/DesktopSidebar'

describe('DesktopSidebar', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('uses clean URLs for Home and Accounts and preserves the month for Budgets', async () => {
        const user = userEvent.setup()

        renderMonthAwareNavigation(<DesktopSidebar />, '2026-07')

        expect(screen.getByRole('link', { name: 'DWMC — Home' })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/accounts')

        await user.click(screen.getByRole('link', { name: 'Budgets' }))

        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-07')
    })

    it('preserves transaction period and filters without carrying History pagination', async () => {
        const user = userEvent.setup()
        render(
            <>
                <DesktopSidebar />
                <MonthLocationProbe />
            </>,
            {
                initialEntries: [
                    '/transactions/list?period=weekly&week=2026-06-29&search=coffee&page=3',
                ],
            },
        )

        const transactionsLink = screen.getByRole('link', { name: 'Transactions' })
        expect(transactionsLink).toHaveAttribute('aria-current', 'page')

        await user.click(transactionsLink)

        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions?period=weekly&week=2026-06-29&search=coffee',
        )
    })
})
