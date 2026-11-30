import { formatCurrency } from '@/lib/format-currency'

type SummaryCardProps = {
    label: string
    value: number
}

export const SummaryCard = ({ label, value }: SummaryCardProps) => (
    <div className="grid min-w-0 grid-rows-[auto_auto] text-center">
        <dt className="row-start-2 text-[10px] font-medium uppercase leading-tight tracking-wide text-foreground sm:text-xs">
            {label}
        </dt>
        <dd className="row-start-1 m-0 min-w-0 break-words text-sm font-semibold leading-tight tabular-nums text-foreground sm:text-base lg:text-lg">
            {formatCurrency(value)}
        </dd>
    </div>
)

export default SummaryCard
