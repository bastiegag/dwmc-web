import '@testing-library/jest-dom/vitest'

import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test/utils/render'

import { AppLayout } from './AppLayout'

const mockLogout = vi.fn()
let mockIsLoggingOut = false

const renderAppLayout = (initialEntry = '/') => {
    return render(<AppLayout />, { initialEntries: [initialEntry] })
}

vi.mock('@/features/auth/hooks', () => ({
    useLogout: () => ({ logout: mockLogout, isPending: mockIsLoggingOut }),
}))

vi.mock('sonner', () => ({
    toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

vi.mock('@/components/layout/ThemeToggle', () => ({
    ThemeToggle: () => null,
}))

describe('AppLayout', () => {
    beforeEach(() => {
        mockLogout.mockReset()
        mockIsLoggingOut = false
    })

    it('keeps Dashboard independent of transaction navigation and stale month queries', () => {
        renderAppLayout('/dashboard?month=2026-06')
        expect(screen.queryByRole('button', { name: /previous month/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next month/i })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('navigation', { name: 'Dashboard sections' }),
        ).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: "Dude, where's my cash? — Home" })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('link', { name: 'DWMC — Home' })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument()
    })

    it('renders the month navigator on Budgets', () => {
        renderAppLayout('/budgets?month=2026-06')
        expect(screen.getByRole('button', { name: /previous month/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /next month/i })).toBeInTheDocument()
    })

    it('leaves the transaction month navigator to the nested Transactions layout', () => {
        renderAppLayout('/transactions/list?month=2026-06')
        expect(screen.queryByRole('button', { name: /previous month/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next month/i })).not.toBeInTheDocument()
    })

    it('hides the month navigator on routes that do not need it', () => {
        renderAppLayout('/accounts')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('provides a focusable target for the skip link', () => {
        renderAppLayout('/accounts')

        expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
            'href',
            '#main-content',
        )
        expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')
    })

    it('calls the existing logout action from the menu', async () => {
        mockLogout.mockResolvedValueOnce(undefined)
        const user = userEvent.setup()
        renderAppLayout()
        await user.click(screen.getByRole('button', { name: 'Open menu' }))
        await user.click(screen.getByRole('button', { name: 'Logout' }))
        expect(mockLogout).toHaveBeenCalledOnce()
    })

    it('disables Logout while the existing mutation is pending', async () => {
        mockIsLoggingOut = true
        const user = userEvent.setup()
        renderAppLayout()
        await user.click(screen.getByRole('button', { name: 'Open menu' }))
        expect(screen.getByRole('button', { name: 'Logging out...' })).toBeDisabled()
    })
})
