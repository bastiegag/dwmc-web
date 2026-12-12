import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import { Card } from '@/components/ui'

import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { fromMoneyCents, toMoneyCents } from '@/shared/money'

import { getBudgetSectionColorMap } from './budget-planning-summary-colors'

type BudgetPlanningSummaryProps = {
    sections: BudgetSectionGroup[]
}

const NEUTRAL_SECTION_COLOR = 'var(--muted-foreground)'

const percentageFormatter = new Intl.NumberFormat('en-CA', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
})

export const BudgetPlanningSummary = ({ sections }: BudgetPlanningSummaryProps) => {
    const totalPlannedCents = sections.reduce(
        (total, section) => total + toMoneyCents(section.totalPlanned),
        0n,
    )
    const totalPlanned = fromMoneyCents(totalPlannedCents)
    const budgetedCategoryCount = new Set(
        sections.flatMap((section) => section.budgets.map((budget) => budget.category.id)),
    ).size
    const chartSections = sections.filter((section) => section.totalPlanned > 0)
    const colorsBySectionId = getBudgetSectionColorMap(sections)
    const distributionSummary =
        totalPlannedCents === 0n
            ? 'No planned spending to distribute by section.'
            : `Planned spending distribution: ${chartSections
                  .map((section) => {
                      const sectionCents = toMoneyCents(section.totalPlanned)
                      const tenthsPercent =
                          (sectionCents * 1000n + totalPlannedCents / 2n) / totalPlannedCents
                      return `${section.sectionName}, ${formatCurrency(section.totalPlanned)}, ${percentageFormatter.format(Number(tenthsPercent) / 10)} percent`
                  })
                  .join('; ')}.`

    return (
        <Card className="min-w-0">
            <div className="space-y-4">
                <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold">Budget plan</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {budgetedCategoryCount}{' '}
                            {budgetedCategoryCount === 1
                                ? 'category budgeted'
                                : 'categories budgeted'}
                        </p>
                    </div>
                    <div className="min-w-0 text-right">
                        <p className="text-sm text-muted-foreground">Total planned</p>
                        <p className="break-all text-2xl font-semibold tabular-nums">
                            {formatCurrency(totalPlanned)}
                        </p>
                    </div>
                </div>

                <div className="grid min-w-0 grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.2fr)]">
                    <div
                        className="mx-auto h-52 w-full max-w-64 min-w-0"
                        role="img"
                        aria-label={distributionSummary}
                    >
                        {totalPlannedCents === 0n ? (
                            <div className="grid h-full place-items-center">
                                <div className="grid size-36 place-items-center rounded-full border-[1.4rem] border-muted text-center text-xs text-muted-foreground">
                                    No planned
                                    <br />
                                    spending
                                </div>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                <PieChart accessibilityLayer>
                                    <Pie
                                        data={chartSections}
                                        dataKey="totalPlanned"
                                        nameKey="sectionName"
                                        innerRadius="62%"
                                        outerRadius="88%"
                                        paddingAngle={2}
                                        stroke="none"
                                        isAnimationActive={false}
                                    >
                                        {chartSections.map((section) => {
                                            const color =
                                                colorsBySectionId.get(section.sectionId) ??
                                                NEUTRAL_SECTION_COLOR
                                            return <Cell key={section.sectionId} fill={color} />
                                        })}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value) =>
                                            typeof value === 'number'
                                                ? formatCurrency(value)
                                                : String(value ?? '')
                                        }
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    <ul
                        aria-label="Planned spending by section"
                        className="min-w-0 divide-y divide-border/60"
                    >
                        {sections.map((section) => {
                            const sectionCents = toMoneyCents(section.totalPlanned)
                            const tenthsPercent =
                                totalPlannedCents === 0n
                                    ? null
                                    : (sectionCents * 1000n + totalPlannedCents / 2n) /
                                      totalPlannedCents
                            return (
                                <li
                                    key={section.sectionId}
                                    className="flex min-w-0 items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                    data-section-id={section.sectionId}
                                >
                                    <span className="flex min-w-0 items-center gap-2">
                                        <span
                                            className="size-3 shrink-0 rounded-full"
                                            aria-hidden="true"
                                            data-testid="budget-section-color-indicator"
                                            data-color={
                                                colorsBySectionId.get(section.sectionId) ??
                                                NEUTRAL_SECTION_COLOR
                                            }
                                            style={{
                                                backgroundColor:
                                                    colorsBySectionId.get(section.sectionId) ??
                                                    NEUTRAL_SECTION_COLOR,
                                            }}
                                        />
                                        <span className="break-words text-sm font-medium">
                                            {section.sectionName}
                                        </span>
                                    </span>
                                    <span className="min-w-0 shrink-0 text-right">
                                        <span className="block break-all text-sm font-medium tabular-nums">
                                            {formatCurrency(section.totalPlanned)}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {tenthsPercent === null
                                                ? '—'
                                                : `${percentageFormatter.format(Number(tenthsPercent) / 10)}%`}
                                        </span>
                                    </span>
                                </li>
                            )
                        })}
                        {sections.length === 0 ? (
                            <li className="py-2 text-sm text-muted-foreground">
                                No sections available.
                            </li>
                        ) : null}
                    </ul>
                </div>
            </div>
        </Card>
    )
}
