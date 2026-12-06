import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/utils/render'
import { TransactionIconBadge } from './TransactionIconBadge'

describe('TransactionIconBadge', () => {
    it('uses the category finance icon and validated semantic section color', () => {
        render(
            <TransactionIconBadge
                type="EXPENSE"
                categoryIcon="shopping-bag"
                sectionColor="secondary"
            />,
        )

        const badge = screen.getByRole('img', { name: 'expense transaction' })
        expect(badge).toHaveClass('size-9')
        expect(badge.querySelector('svg')).toHaveClass('size-4')
        expect(badge).toHaveClass('bg-secondary')
        expect(badge).toHaveAttribute(
            'style',
            expect.stringContaining('color: var(--secondary-foreground)'),
        )
        expect(badge.querySelector('svg')).toHaveClass('lucide-shopping-bag')
    })

    it('uses a neutral badge and fallback icon when category data is invalid', () => {
        render(
            <TransactionIconBadge
                type="EXPENSE"
                categoryIcon="invalid-icon"
                sectionColor="invalid-color"
            />,
        )

        const badge = screen.getByRole('img', { name: 'expense transaction' })
        expect(badge).toHaveClass('bg-muted', 'text-foreground')
        expect(badge.querySelector('svg')).toHaveClass('lucide-wallet')
    })

    it.each([
        ['TRANSFER', 'info', 'transfer transaction'],
        ['ADJUSTMENT', 'warning', 'adjustment transaction'],
    ] as const)('uses the %s semantic badge treatment', (type, color, label) => {
        render(<TransactionIconBadge type={type} />)

        expect(screen.getByRole('img', { name: label })).toHaveClass(`bg-${color}`)
    })
})
