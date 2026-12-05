import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@/test/utils/render'
import { SummaryCards } from './SummaryCards'

describe('SummaryCards', () => {
    it('displays three equal zero-value metrics and keeps transaction count separate', () => {
        const { container } = render(
            <SummaryCards
                totals={{
                    incomeTotal: 0,
                    expenseTotal: 0,
                    adjustmentTotal: 0,
                    transferTotal: 0,
                    netTotal: 0,
                    transactionCount: 0,
                }}
            />,
        )

        const metrics = container.querySelector('dl')
        expect(metrics).toHaveClass('grid-cols-3')
        expect(metrics?.querySelectorAll('dt')).toHaveLength(3)
        expect(metrics?.querySelectorAll('dd')).toHaveLength(3)
        expect(screen.getByText('Income')).toBeInTheDocument()
        expect(screen.getByText('Expenses')).toBeInTheDocument()
        expect(screen.getByText('Net balance')).toBeInTheDocument()
        expect(screen.getAllByText(/0,00\s*\$/)).toHaveLength(3)
        expect(screen.getByText('0 transactions this month')).toBeInTheDocument()
        expect(screen.queryByText('Transactions')).not.toBeInTheDocument()
        expect(screen.queryByText('Break-even')).not.toBeInTheDocument()
    })

    it('formats large values without collapsing the columns and preserves a negative net', () => {
        const { container } = render(
            <SummaryCards
                totals={{
                    incomeTotal: 123456789.99,
                    expenseTotal: 98765432.1,
                    adjustmentTotal: 0,
                    transferTotal: 0,
                    netTotal: -1234567.89,
                    transactionCount: 123456,
                }}
            />,
        )

        expect(screen.getByText(/123\s*456\s*789,99\s*\$/)).toBeInTheDocument()
        expect(screen.getByText(/98\s*765\s*432,10\s*\$/)).toBeInTheDocument()
        expect(screen.getByText(/-1\s*234\s*567,89\s*\$/)).toBeInTheDocument()
        expect(screen.getByText('Net balance')).toBeInTheDocument()
        expect(screen.getByText('123456 transactions this month')).toBeInTheDocument()

        const metrics = container.querySelector('dl')
        expect(metrics).toHaveClass('grid-cols-3')
        expect(metrics?.querySelectorAll(':scope > div')).toHaveLength(3)
        metrics?.querySelectorAll('dd').forEach((value) => {
            expect(value).toHaveClass('min-w-0', 'break-words')
        })
    })
})
