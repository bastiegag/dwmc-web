import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/utils/render'
import { TransactionsSectionNavigation } from './TransactionsSectionNavigation'

describe('TransactionsSectionNavigation', () => {
    it('preserves transaction state and marks the active view', () => {
        render(<TransactionsSectionNavigation search="?month=2026-06&search=coffee" />, {
            initialEntries: ['/transactions/list?month=2026-06&search=coffee'],
        })

        expect(screen.getByRole('navigation', { name: 'Transactions views' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute(
            'href',
            '/transactions?month=2026-06&search=coffee',
        )
        expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
            'aria-current',
            'page',
        )
        expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
            'href',
            '/transactions/list?month=2026-06&search=coffee',
        )
    })
})
