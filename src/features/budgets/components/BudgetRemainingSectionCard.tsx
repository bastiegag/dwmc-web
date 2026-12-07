import { AlertTriangle, Plus } from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'
import { BudgetCategoryProgress } from './BudgetCategoryProgress'

type BudgetRemainingSectionCardProps = {
    section: BudgetSectionGroup
    onSelectBudget: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
}

export const BudgetRemainingSectionCard = ({
    section,
    onSelectBudget,
    onAddCategory,
}: BudgetRemainingSectionCardProps) => {
    const overBudgetCount = section.budgets.filter(
        (budget) => budget.isOverBudget || budget.remaining < 0,
    ).length
    const colorClassName = isSemanticColor(section.sectionColor)
        ? getSemanticColorClassName(section.sectionColor)
        : undefined

    return (
        <Card className="flex h-full min-w-0 flex-col">
            <section aria-labelledby={`remaining-budget-section-${section.sectionId}`}>
                <header className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            className={`mt-1.5 size-3 shrink-0 rounded-full ${colorClassName ?? 'bg-muted'}`}
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h2
                                id={`remaining-budget-section-${section.sectionId}`}
                                className="break-words text-base font-semibold leading-6"
                            >
                                {section.sectionName}
                            </h2>
                            {overBudgetCount > 0 ? (
                                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive-border">
                                    <AlertTriangle
                                        className="size-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {overBudgetCount}{' '}
                                    {overBudgetCount === 1
                                        ? 'category over budget'
                                        : 'categories over budget'}
                                </p>
                            ) : null}
                        </div>
                    </div>
                    <div className="min-w-0 shrink-0 text-right">
                        <p className="text-xs text-muted-foreground">Section remaining</p>
                        <p
                            className={`mt-1 break-all text-base font-semibold tabular-nums ${section.totalRemaining < 0 ? 'text-destructive-border' : ''}`}
                        >
                            {formatCurrency(section.totalRemaining)}
                        </p>
                    </div>
                </header>

                {section.budgets.length > 0 ? (
                    <ul
                        aria-label={`${section.sectionName} remaining budgets`}
                        className="mt-3 grid grid-cols-2 divide-y divide-border/60 min-[380px]:grid-cols-3 md:grid-cols-3 lg:grid-cols-4"
                    >
                        {section.budgets.map((budget) => (
                            <BudgetCategoryProgress
                                key={budget.id}
                                budget={budget}
                                sectionColor={section.sectionColor}
                                onSelect={onSelectBudget}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        No budgets in this section yet.
                    </p>
                )}

                {!section.isArchived ? (
                    <div className="mt-2 border-t border-border/60 pt-2">
                        <Button
                            type="button"
                            variant="link"
                            className="min-h-11 w-full justify-start"
                            aria-label={`Add category to ${section.sectionName} budget`}
                            onClick={() => onAddCategory(section.sectionId)}
                        >
                            <Plus aria-hidden="true" />
                            Add category
                        </Button>
                    </div>
                ) : null}
            </section>
        </Card>
    )
}
