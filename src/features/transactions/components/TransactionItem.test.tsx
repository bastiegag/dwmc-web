import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import TransactionItem from '@/features/transactions/components/TransactionItem'
import { createTransaction } from '@/test/fixtures/domain'
import { formatCurrency } from '@/lib/format-currency'

describe('TransactionItem', () => {
    it('opens the edit callback from the full transaction row', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const transaction = createTransaction({ merchant: null, note: 'Opening balance' })

        render(<TransactionItem transaction={transaction} onEdit={onEdit} />)

        const row = screen.getByRole('button', { name: /Opening balance/ })
        expect(row).toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Actions for transaction/ }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('menuitem', { name: /Archive transaction/ }),
        ).not.toBeInTheDocument()
        await user.click(row)
        expect(onEdit).toHaveBeenCalledTimes(1)
        expect(onEdit).toHaveBeenCalledWith(transaction)
    })

    it.each(['{Enter}', ' '])('supports keyboard activation with %s', async (key) => {
        const user = userEvent.setup()
        const onEdit = vi.fn()

        render(<TransactionItem transaction={createTransaction()} onEdit={onEdit} />)
        const row = screen.getByRole('button', { name: /Local Market/ })
        row.focus()
        await user.keyboard(key)

        expect(onEdit).toHaveBeenCalledTimes(1)
    })

    it('renders fallback descriptions and transfer account labels', () => {
        const transaction = createTransaction({
            type: 'TRANSFER',
            date: 'not-a-date',
            merchant: null,
            note: null,
            account: null,
            fromAccount: null,
            toAccount: null,
        })

        render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

        expect(screen.getByText('not-a-date')).toBeInTheDocument()
        expect(screen.getByText('Transfer')).toBeInTheDocument()
        expect(screen.getByText('From → To')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Transfer/ })).toBeInTheDocument()
    })

    it.each([
        ['INCOME', 'INCOME', 1250.5],
        ['EXPENSE', 'EXPENSE', 87.25],
        ['TRANSFER', 'TRANSFER', 500],
        ['ADJUSTMENT', 'ADJUSTMENT', -125.75],
    ] as const)('renders %s with a formatted amount and text label', (type, label, amount) => {
        render(
            <TransactionItem transaction={createTransaction({ type, amount })} onEdit={vi.fn()} />,
        )

        expect(screen.getByText(label)).toBeInTheDocument()
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(amount)),
        ).toBeInTheDocument()
    })

    it('keeps long category names readable in the selected row', () => {
        const transaction = createTransaction({
            category: {
                id: 'category-long',
                name: 'A very long category name that should remain readable on narrow screens',
                icon: 'shopping-bag',
                sectionId: 'section-1',
            },
            categoryId: 'category-long',
        })

        render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

        expect(
            screen.getByText(
                /A very long category name that should remain readable on narrow screens/,
            ),
        ).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Local Market/ })).toBeVisible()
    })
})
