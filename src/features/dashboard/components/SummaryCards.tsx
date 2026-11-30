import { Card } from '@/components/ui'
import type { MonthlySummary } from '@/features/dashboard/types/summary.types'
import { SummaryCard } from './SummaryCard'

type SummaryCardsProps = {
    totals: MonthlySummary['totals']
}

export const SummaryCards = ({ totals }: SummaryCardsProps) => {
    const { incomeTotal, expenseTotal, netTotal, transactionCount } = totals

    return (
        <Card className="shadow-none">
            <dl
                aria-label="Monthly totals"
                className="grid grid-cols-3 gap-1 rounded-lg bg-muted px-2 py-3 sm:gap-3 sm:px-4 sm:py-4"
            >
                <SummaryCard label="Income" value={incomeTotal} />
                <SummaryCard label="Expenses" value={expenseTotal} />
                <SummaryCard label="Net balance" value={netTotal} />
            </dl>
            <p className="mt-2 text-center text-xs text-muted-foreground">
                {transactionCount} {transactionCount === 1 ? 'transaction' : 'transactions'} this
                month
            </p>
        </Card>
    )
}

export default SummaryCards
