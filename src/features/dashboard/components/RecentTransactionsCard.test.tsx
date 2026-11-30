import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@/test/utils/render'
import { RecentTransactionsCard } from './RecentTransactionsCard'
import type { SummaryRecentTransaction } from '@/features/dashboard/types/summary.types'
import { formatCurrency } from '@/lib/format-currency'

const transactions: SummaryRecentTransaction[] = [
    {
        id: 'expense',
        type: 'EXPENSE',
        amount: 45.5,
        date: '2026-06-30T12:00:00.000Z',
        merchant: 'Grocery Store',
        note: null,
        accountId: 'checking',
        categoryId: 'groceries',
        account: { id: 'checking', name: 'Chequing', color: 'primary', icon: 'wallet' },
        category: {
            id: 'groceries',
            name: 'Groceries',
            icon: 'shopping-bag',
            sectionId: 'needs',
        },
    },
    {
        id: 'income',
        type: 'INCOME',
        amount: 3200,
        date: '2026-06-15',
        merchant: null,
        note: 'Monthly salary',
        accountId: 'checking',
        categoryId: 'salary',
        category: {
            id: 'salary',
            name: 'Salary',
            icon: 'briefcase-business',
            sectionId: 'income',
        },
    },
]

describe('RecentTransactionsCard', () => {
    it('renders shared rows, category context, formatted amounts, and selected-month navigation', () => {
        render(
            <RecentTransactionsCard
                transactions={transactions}
                sectionColorsById={{ needs: 'secondary', income: 'success' }}
            />,
            { initialEntries: ['/dashboard?month=2026-06'] },
        )

        const list = screen.getByRole('list', { name: 'Recent transactions' })
        expect(within(list).getAllByRole('listitem')).toHaveLength(2)
        expect(screen.getByText('Groceries · Chequing')).toBeInTheDocument()
        expect(screen.getByText('Salary')).toBeInTheDocument()
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(45.5)),
        ).toBeInTheDocument()
        expect(screen.getByText('Jun 30, 2026')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View all transactions' })).toHaveAttribute(
            'href',
            '/transactions?month=2026-06',
        )
    })

    it('uses a neutral badge and fallback context when category data is unavailable', () => {
        const missingCategory = {
            ...transactions[0],
            category: null,
            categoryId: 'missing-category',
        }

        render(<RecentTransactionsCard transactions={[missingCategory]} />)

        expect(screen.getByText(/Category unavailable/)).toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'expense transaction' })).toHaveClass('bg-muted')
    })

    it('keeps the card and navigation for an empty recent list', () => {
        render(<RecentTransactionsCard transactions={[]} />, {
            initialEntries: ['/dashboard?month=2026-06'],
        })

        expect(screen.getByText('No recent transactions.')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View all transactions' })).toHaveAttribute(
            'href',
            '/transactions?month=2026-06',
        )
    })
})
