import { memo } from 'react'
import { Card } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import type { SummaryAccountBreakdown } from '@/features/dashboard/types/summary.types'

type Props = {
    items: SummaryAccountBreakdown[]
}

type AccountBreakdownRowProps = Pick<
    SummaryAccountBreakdown,
    'name' | 'type' | 'netTotal' | 'transactionCount'
>

const AccountBreakdownRow = memo(function AccountBreakdownRow({
    name,
    type,
    netTotal,
    transactionCount,
}: AccountBreakdownRowProps) {
    return (
        <li className="grid grid-cols-2 items-center gap-x-4">
            <div className="min-w-0">
                <div className="break-words font-medium">{name}</div>
                <div className="text-sm text-muted-foreground">{type}</div>
            </div>
            <div className="min-w-0 text-right">
                <div className="break-words font-semibold tabular-nums">
                    {formatCurrency(netTotal)}
                </div>
                <div className="text-sm text-muted-foreground">
                    {transactionCount} {transactionCount === 1 ? 'transaction' : 'transactions'}
                </div>
            </div>
        </li>
    )
})

export const AccountBreakdownCard = memo(function AccountBreakdownCard({ items }: Props) {
    return (
        <Card
            title="Monthly account activity"
            description="Overview of your account activity for the month"
        >
            {items.length === 0 ? (
                <div className="text-sm text-muted-foreground">No accounts to show.</div>
            ) : (
                <ul className="space-y-3">
                    {items.map((account) => (
                        <AccountBreakdownRow
                            key={account.accountId}
                            name={account.name}
                            type={account.type}
                            netTotal={account.netTotal}
                            transactionCount={account.transactionCount}
                        />
                    ))}
                </ul>
            )}
        </Card>
    )
})

export default AccountBreakdownCard
