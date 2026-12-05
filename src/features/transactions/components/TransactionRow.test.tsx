import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/utils/render'
import { TransactionRow } from './TransactionRow'
import { formatCurrency } from '@/lib/format-currency'

describe('TransactionRow', () => {
    it('formats the raw amount and calendar date while keeping transaction type visible', () => {
        render(
            <TransactionRow
                type="EXPENSE"
                amount={84.32}
                date="2026-11-06T23:30:00.000Z"
                description="Neighbourhood Market"
                secondaryText="Groceries · Chequing"
            />,
        )

        expect(screen.getByText('Neighbourhood Market')).toBeInTheDocument()
        expect(screen.getByText('EXPENSE')).toBeInTheDocument()
        expect(screen.getByText('Groceries · Chequing')).toBeInTheDocument()
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(84.32)),
        ).toBeInTheDocument()
        expect(screen.getByText('Nov 6, 2026')).toHaveAttribute('datetime', '2026-11-06')
    })

    it('preserves signed adjustments and can omit the row date when grouped by date', () => {
        render(
            <TransactionRow
                type="ADJUSTMENT"
                amount={-125.75}
                date="2026-11-06"
                description="Reconciliation"
                secondaryText="Chequing"
                showDate={false}
            />,
        )

        expect(
            screen.getByText(
                (_, element) =>
                    element?.children.length === 0 &&
                    element.textContent === formatCurrency(-125.75),
            ),
        ).toBeInTheDocument()
        expect(screen.queryByText('Nov 6, 2026')).not.toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'adjustment transaction' })).toBeInTheDocument()
    })
})
