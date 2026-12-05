import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/utils/render'
import { TransactionsSectionNavigation } from './TransactionsSectionNavigation'

describe('TransactionsSectionNavigation', () => {
    it('preserves transaction state and marks the active view', () => {
        render(
            <TransactionsSectionNavigation search="?period=weekly&week=2026-06-29&search=coffee" />,
            { initialEntries: ['/transactions/list?period=weekly&week=2026-06-29&search=coffee'] },
        )

        expect(screen.getByRole('navigation', { name: 'Transactions views' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute(
            'href',
            '/transactions?period=weekly&week=2026-06-29&search=coffee',
        )
        expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
            'aria-current',
            'page',
        )
        expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
            'href',
            '/transactions/list?period=weekly&week=2026-06-29&search=coffee',
        )
    })
})
