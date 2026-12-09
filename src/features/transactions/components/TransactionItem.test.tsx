import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import TransactionItem from '@/features/transactions/components/TransactionItem'

import { formatCurrency } from '@/lib/format-currency'
import { createTransaction } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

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
            screen.queryByRole('menuitem', { name: /Delete transaction/ }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('menuitem', { name: /Delete transaction/ }),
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

    it('renders a neutral fallback for both missing transfer account relations', () => {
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
        expect(screen.getByText('Deleted account → Deleted account')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Transfer/ })).toBeInTheDocument()
    })

    it.each(['INCOME', 'EXPENSE'] as const)(
        'shows the deleted account fallback for %s transactions',
        (type) => {
            const transaction = createTransaction({
                type,
                accountId: null,
                account: null,
            })

            render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

            expect(screen.getByText(/· Deleted account/)).toBeInTheDocument()
        },
    )

    it.each([
        ['INCOME', 'INCOME', 1250.5],
        ['EXPENSE', 'EXPENSE', 87.25],
        ['TRANSFER', 'TRANSFER', 500],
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
