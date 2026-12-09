import { describe, expect, it } from 'vitest'

import type { SummaryCategoryBreakdown } from '@/features/dashboard/types/summary.types'

import { formatCurrency } from '@/lib/format-currency'
import { render, screen } from '@/test/utils/render'

import { CategoryBreakdownCard } from './CategoryBreakdownCard'

const categories: SummaryCategoryBreakdown[] = [
    {
        categoryId: 'groceries',
        name: 'Groceries',
        icon: 'shopping-bag',
        section: { id: 'needs', name: 'Needs', color: 'secondary' },
        total: 250,
        transactionCount: 4,
        percentage: 37.5,
    },
    {
        categoryId: 'transport',
        name: 'Transportation',
        icon: 'car',
        section: { id: 'wants', name: 'Wants', color: 'success' },
        total: 100,
        transactionCount: 2,
        percentage: 20,
    },
    {
        categoryId: 'dining',
        name: 'Dining',
        icon: 'utensils',
        section: { id: 'needs', name: 'Needs', color: 'secondary' },
        total: 50,
        transactionCount: 1,
        percentage: 10,
    },
]

describe('CategoryBreakdownCard', () => {
    it('shows category totals, counts, and accessible percentage rings in three columns', () => {
        render(<CategoryBreakdownCard title="Top expense categories" items={categories} />)

        expect(screen.getByRole('heading', { name: 'Top expense categories' })).toBeInTheDocument()
        expect(screen.getByRole('list')).toHaveClass('grid-cols-3')
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(250)),
        ).toBeInTheDocument()
        expect(screen.getByText('4 transactions')).toBeInTheDocument()

        const progress = screen.getByRole('progressbar', { name: 'Groceries share of expenses' })
        expect(progress).toHaveAttribute('aria-valuenow', '37.5')
        expect(progress).toHaveAttribute('aria-valuetext', '37.5% of monthly expenses')
        expect(progress.querySelector('circle:nth-of-type(2)')).toHaveClass('stroke-secondary')
    })

    it('clamps only the visual ring and uses neutral styling for invalid icon or color data', () => {
        const category: SummaryCategoryBreakdown = {
            ...categories[0],
            icon: 'unknown-icon',
            section: { id: 'unknown', name: 'Unknown', color: 'unknown-color' },
            percentage: 140,
        }

        render(<CategoryBreakdownCard title="Top expense categories" items={[category]} />)

        const progress = screen.getByRole('progressbar', { name: 'Groceries share of expenses' })
        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress).toHaveAttribute('aria-valuetext', '140% of monthly expenses')
        expect(progress.querySelector('circle:nth-of-type(2)')).toHaveClass(
            'stroke-muted-foreground',
        )
        expect(progress.querySelector('.lucide-wallet')).toBeInTheDocument()
    })

    it('applies a valid section color even when the category icon is invalid', () => {
        const category: SummaryCategoryBreakdown = {
            ...categories[0],
            icon: 'unknown-icon',
            section: { id: 'needs', name: 'Needs', color: 'success' },
        }

        render(<CategoryBreakdownCard title="Top expense categories" items={[category]} />)

        const progress = screen.getByRole('progressbar', { name: 'Groceries share of expenses' })
        expect(progress.querySelector('circle:nth-of-type(2)')).toHaveClass('stroke-success')
        expect(progress.querySelector('.bg-success')).toBeInTheDocument()
        expect(progress.querySelector('.lucide-wallet')).toBeInTheDocument()
    })

    it('keeps invalid percentages accessible', () => {
        const invalid = { ...categories[0], percentage: Number.NaN }
        render(<CategoryBreakdownCard title="Top expense categories" items={[invalid]} />)

        expect(
            screen.getByRole('progressbar', { name: 'Groceries share of expenses' }),
        ).toHaveAttribute('aria-valuetext', 'Percentage unavailable')
    })

    it('renders an empty state', () => {
        render(<CategoryBreakdownCard title="Top expense categories" items={[]} />)
        expect(screen.getByText('No categories to show.')).toBeInTheDocument()
    })
})
